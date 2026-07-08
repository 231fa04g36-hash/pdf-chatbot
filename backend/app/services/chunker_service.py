import logging
from typing import List, Dict, Any
from app.core.config import settings

logger = logging.getLogger("app.services.chunker")

try:
    from langchain_text_splitters import RecursiveCharacterTextSplitter
except ImportError:
    RecursiveCharacterTextSplitter = None

# OLD: chunked document pages extracting only basic page number and indexes — replaced below to forward was_multi_column and had_tables flags to the chunks metadata
# def chunk_document_pages(
#     pages: List[Dict[str, Any]],
#     chunk_size: int | None = None,
#     chunk_overlap: int | None = None
# ) -> List[Dict[str, Any]]:
#     """
#     Splits extracted PDF page structures into smaller text chunks using RecursiveCharacterTextSplitter.
#     Attaches chunk_index and page_number metadata to each chunk.
#     """
#     global RecursiveCharacterTextSplitter
#     if RecursiveCharacterTextSplitter is None:
#         try:
#             from langchain_text_splitters import RecursiveCharacterTextSplitter
#         except ImportError:
#             raise RuntimeError("langchain-text-splitters is not installed in the virtual environment.")
# 
#     size = chunk_size if chunk_size is not None else settings.DEFAULT_CHUNK_SIZE
#     overlap = chunk_overlap if chunk_overlap is not None else settings.DEFAULT_CHUNK_OVERLAP
# 
#     # Instantiate text splitter using LangChain
#     splitter = RecursiveCharacterTextSplitter(
#         chunk_size=size,
#         chunk_overlap=overlap,
#         length_function=len
#     )
# 
#     chunks = []
#     chunk_index = 0
# 
#     for page in pages:
#         page_number = page.get("page_number")
#         text = page.get("text", "")
# 
#         # Skip empty pages
#         if not text.strip():
#             continue
# 
#         # Split text of this single page to keep page number metadata bounds
#         split_texts = splitter.split_text(text)
#         for snippet in split_texts:
#             trimmed_snippet = snippet.strip()
#             if not trimmed_snippet:
#                 continue
# 
#             chunks.append({
#                 "chunk_index": chunk_index,
#                 "page_number": page_number,
#                 "text": trimmed_snippet,
#                 "char_count": len(trimmed_snippet)
#             })
#             chunk_index += 1
# 
#     logger.info(
#         f"Document chunking complete: partitioned {len(pages)} pages into {len(chunks)} chunks "
#         f"(chunk_size={size}, overlap={overlap})"
#     )
#     return chunks

def chunk_document_pages(
    pages: List[Dict[str, Any]],
    chunk_size: int | None = None,
    chunk_overlap: int | None = None
) -> List[Dict[str, Any]]:
    """
    Splits extracted PDF page structures into smaller text chunks using RecursiveCharacterTextSplitter.
    Attaches chunk_index, page_number, was_multi_column, and had_tables metadata to each chunk.
    """
    global RecursiveCharacterTextSplitter
    if RecursiveCharacterTextSplitter is None:
        try:
            from langchain_text_splitters import RecursiveCharacterTextSplitter
        except ImportError:
            raise RuntimeError("langchain-text-splitters is not installed in the virtual environment.")

    size = chunk_size if chunk_size is not None else settings.DEFAULT_CHUNK_SIZE
    overlap = chunk_overlap if chunk_overlap is not None else settings.DEFAULT_CHUNK_OVERLAP

    # Instantiate text splitter using LangChain
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=size,
        chunk_overlap=overlap,
        length_function=len
    )

    chunks = []
    chunk_index = 0

    for page in pages:
        page_number = page.get("page_number")
        text = page.get("text", "")
        was_multi_column = page.get("was_multi_column", False)
        had_tables = page.get("had_tables", False)

        # Skip empty pages
        if not text.strip():
            continue

        # Split text of this single page to keep page number metadata bounds
        split_texts = splitter.split_text(text)
        for snippet in split_texts:
            trimmed_snippet = snippet.strip()
            if not trimmed_snippet:
                continue

            chunks.append({
                "chunk_index": chunk_index,
                "page_number": page_number,
                "text": trimmed_snippet,
                "char_count": len(trimmed_snippet),
                "was_multi_column": was_multi_column,
                "had_tables": had_tables
            })
            chunk_index += 1

    logger.info(
        f"Document chunking complete: partitioned {len(pages)} pages into {len(chunks)} chunks "
        f"(chunk_size={size}, overlap={overlap})"
    )
    return chunks

