import logging
import uuid
import hashlib
from typing import List, Dict, Any
from app.core.config import settings
from app.core.exceptions import DocumentNotIndexedException, ExternalServiceException

logger = logging.getLogger("app.services.vector_store")

# Lazy import statement to prevent circular dependencies or PyTorch/Chroma load overhead
try:
    import chromadb
    HAS_CHROMADB = True
except ImportError:
    HAS_CHROMADB = False

class VectorStoreService:
    """
    Manages isolated document collection vector storages inside ChromaDB.
    """
    def __init__(self):
        self._client = None

    def _get_client(self):
        try:
            import chromadb
        except ImportError:
            raise RuntimeError("chromadb library is not installed in the virtual environment.")
        
        if self._client is None:
            logger.info(f"Initializing persistent ChromaDB client at: '{settings.CHROMA_PERSIST_DIR}'")
            self._client = chromadb.PersistentClient(
                path=settings.CHROMA_PERSIST_DIR,
                settings=chromadb.Settings(anonymized_telemetry=False)
            )
        return self._client

    def get_collection_name(self, doc_id: uuid.UUID | str) -> str:
        """
        Generates a deterministic collection name using the MD5 hash of the document ID.
        Avoids file collision across name matches.
        """
        doc_str = str(doc_id)
        return f"col_{hashlib.md5(doc_str.encode('utf-8')).hexdigest()}"

# OLD: stored document chunks with only page_number, chunk_index, and source_document_id metadata — replaced below to add was_multi_column and had_tables flags to ChromaDB metadata
#     def store_document_chunks(
#         self,
#         doc_id: uuid.UUID,
#         chunks: List[Dict[str, Any]],
#         embeddings: List[List[float]]
#     ) -> str:
#         """
#         Creates a dedicated collection for a document and adds chunk strings, embeddings, and page metadata.
#         """
#         if not chunks:
#             return ""
# 
#         client = self._get_client()
#         collection_name = self.get_collection_name(doc_id)
#         logger.info(f"Storing chunks in ChromaDB collection: '{collection_name}' for doc ID '{doc_id}'")
# 
#         try:
#             # Delete collection if it already exists to guarantee a clean override
#             try:
#                 client.delete_collection(name=collection_name)
#             except Exception:
#                 pass
# 
#             collection = client.create_collection(
#                 name=collection_name,
#                 metadata={"hnsw:space": "cosine"}
#             )
# 
#             ids = []
#             documents = []
#             metadatas = []
# 
#             for chunk, emb in zip(chunks, embeddings):
#                 chunk_idx = chunk["chunk_index"]
#                 ids.append(f"{doc_id}_chunk_{chunk_idx}")
#                 documents.append(chunk["text"])
#                 metadatas.append({
#                     "page_number": chunk["page_number"],
#                     "chunk_index": chunk_idx,
#                     "source_document_id": str(doc_id)
#                 })
# 
#             collection.add(
#                 ids=ids,
#                 documents=documents,
#                 embeddings=embeddings,
#                 metadatas=metadatas
#             )
#             logger.info(f"Successfully indexed {len(chunks)} chunks in collection: '{collection_name}'")
#             return collection_name
# 
#         except Exception as e:
#             logger.error(f"Failed to write chunks to ChromaDB collection '{collection_name}': {e}")
#             raise ExternalServiceException(f"Failed to write vectors to the database: {str(e)}")

    def store_document_chunks(
        self,
        doc_id: uuid.UUID,
        chunks: List[Dict[str, Any]],
        embeddings: List[List[float]]
    ) -> str:
        """
        Creates a dedicated collection for a document and adds chunk strings, embeddings, and page metadata (including columns and tables flags).
        """
        if not chunks:
            return ""

        client = self._get_client()
        collection_name = self.get_collection_name(doc_id)
        logger.info(f"Storing chunks in ChromaDB collection: '{collection_name}' for doc ID '{doc_id}'")

        try:
            # Delete collection if it already exists to guarantee a clean override
            try:
                client.delete_collection(name=collection_name)
            except Exception:
                pass

            collection = client.create_collection(
                name=collection_name,
                metadata={"hnsw:space": "cosine"}
            )

            ids = []
            documents = []
            metadatas = []

            for chunk, emb in zip(chunks, embeddings):
                chunk_idx = chunk["chunk_index"]
                ids.append(f"{doc_id}_chunk_{chunk_idx}")
                documents.append(chunk["text"])
                metadatas.append({
                    "page_number": chunk["page_number"],
                    "chunk_index": chunk_idx,
                    "source_document_id": str(doc_id),
                    "was_multi_column": chunk.get("was_multi_column", False),
                    "had_tables": chunk.get("had_tables", False)
                })

            collection.add(
                ids=ids,
                documents=documents,
                embeddings=embeddings,
                metadatas=metadatas
            )
            logger.info(f"Successfully indexed {len(chunks)} chunks in collection: '{collection_name}'")
            return collection_name

        except Exception as e:
            logger.error(f"Failed to write chunks to ChromaDB collection '{collection_name}': {e}")
            raise ExternalServiceException(f"Failed to write vectors to the database: {str(e)}")


    def query_similar_chunks(
        self,
        query_embedding: List[float],
        doc_id: uuid.UUID,
        top_k: int = 5
    ) -> List[Dict[str, Any]]:
        """
        Queries similarity matches on a document collection.
        Translates cosine distance back to a standard similarity score.
        """
        client = self._get_client()
        collection_name = self.get_collection_name(doc_id)

        try:
            collection = client.get_collection(name=collection_name)
        except Exception:
            raise DocumentNotIndexedException(
                f"The vector storage collection for document '{doc_id}' is missing or has been deleted."
            )

        try:
            results = collection.query(
                query_embeddings=[query_embedding],
                n_results=top_k
            )

            matched_chunks = []
            if not results or not results.get("ids") or len(results["ids"][0]) == 0:
                return []

            ids = results["ids"][0]
            docs = results["documents"][0]
            metadatas = results["metadatas"][0]
            # Chroma returns distances; for cosine space: similarity = 1 - distance
            distances = results["distances"][0] if "distances" in results else [0.0] * len(ids)

            for cid, doc, meta, dist in zip(ids, docs, metadatas, distances):
                matched_chunks.append({
                    "id": cid,
                    "text": doc,
                    "page_number": meta.get("page_number"),
                    "chunk_index": meta.get("chunk_index"),
                    "source_document_id": meta.get("source_document_id"),
                    "similarity_score": 1.0 - dist
                })

            return matched_chunks

        except Exception as e:
            logger.error(f"Failed to query ChromaDB collection '{collection_name}': {e}")
            raise ExternalServiceException(f"Failed to query vector database search: {str(e)}")

    def delete_document_collection(self, doc_id: uuid.UUID) -> None:
        """
        Hard deletes the corresponding document collection from the vector database.
        """
        client = self._get_client()
        collection_name = self.get_collection_name(doc_id)
        logger.info(f"Deleting ChromaDB collection: '{collection_name}' for doc ID '{doc_id}'")
        try:
            client.delete_collection(name=collection_name)
        except Exception as e:
            logger.warning(f"ChromaDB collection deletion skipped or failed: {e}")

# Instantiate singleton vector store service instance
vector_store_service = VectorStoreService()
