import { useState, useEffect } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import PropTypes from 'prop-types';
import { X, ChevronLeft, ChevronRight, AlertTriangle } from 'lucide-react';
import { useConversationStore } from '../../../stores/conversationStore';
import Spinner from '../../shared/Spinner/Spinner';
import Button from '../../shared/Button/Button';
import styles from './PdfPageViewer.module.css';

// Vite-specific worker setup
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
pdfjs.GlobalWorkerOptions.workerSrc = workerSrc;

import 'react-pdf/dist/Page/TextLayer.css';
import 'react-pdf/dist/Page/AnnotationLayer.css';

export default function PdfPageViewer({ citation, onClose }) {
  const { activeDocument } = useConversationStore();
  const [numPages, setNumPages] = useState(null);
  const [pageNumber, setPageNumber] = useState(citation?.page || 1);
  const [loadError, setLoadError] = useState(null);

  // Close the viewer on Escape key press
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const isMock = import.meta.env.VITE_USE_MOCK_API === 'true';

  // Decide which file to fetch: local mock sample or backend activeDocument
  const fileUrl = isMock
    ? '/sample.pdf'
    : `${import.meta.env.VITE_API_BASE_URL}/documents/${activeDocument?.document_id}/file`;

  const onDocumentLoadSuccess = ({ numPages: loadedPages }) => {
    setNumPages(loadedPages);
    setLoadError(null);
    if (citation?.page > loadedPages) {
      setPageNumber(1);
    } else {
      setPageNumber(citation?.page || 1);
    }
  };

  const onDocumentLoadError = (err) => {
    console.error(err);
    setLoadError(err.message || 'Failed to load PDF document.');
  };

  const changePage = (offset) => {
    setPageNumber((prevPageNumber) => {
      const nextPage = prevPageNumber + offset;
      return Math.min(Math.max(1, nextPage), numPages || 1);
    });
  };

  const highlightPattern = (text, pattern) => {
    if (!pattern) return text;
    const cleanPattern = pattern.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&');
    const regex = new RegExp(`(${cleanPattern})`, 'gi');
    return text.replace(regex, (match) => `<mark class="highlight">${match}</mark>`);
  };

  const makeTextRenderer = (snippet) => {
    return (textItem) => highlightPattern(textItem.str, snippet);
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.headerRow}>
          <span className={styles.title}>Document Viewer</span>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label="Close viewer"
          >
            <X size={20} />
          </button>
        </div>

        {citation?.snippet && (
          <div className={styles.snippetAlert}>
            <span className={styles.snippetTitle}>Cited Passage:</span>
            <span className={styles.snippetText}>&ldquo;{citation.snippet}&rdquo;</span>
          </div>
        )}
      </div>

      <div className={styles.viewerWorkspace}>
        {loadError ? (
          <div className={styles.errorOverlay}>
            <AlertTriangle className={styles.errorIcon} size={40} />
            <div className={styles.errorTitle}>Error Loading PDF</div>
            <div className={styles.errorText}>{loadError}</div>
          </div>
        ) : (
          <Document
            file={fileUrl}
            onLoadSuccess={onDocumentLoadSuccess}
            onLoadError={onDocumentLoadError}
            loading={
              <div className={styles.loadingOverlay}>
                <Spinner size="md" />
                <span className={styles.pageDetails}>Opening PDF file...</span>
              </div>
            }
          >
            <div className={styles.canvasWrapper}>
              <Page
                pageNumber={pageNumber}
                customTextRenderer={
                  citation?.snippet ? makeTextRenderer(citation.snippet) : undefined
                }
                loading={
                  <div className={styles.loadingOverlay}>
                    <Spinner size="md" />
                    <span>Rendering page {pageNumber}...</span>
                  </div>
                }
                error={
                  <div className={styles.errorOverlay}>
                    <AlertTriangle size={32} />
                    <span>Failed to render page.</span>
                  </div>
                }
                width={380}
              />
            </div>
          </Document>
        )}
      </div>

      {numPages && !loadError && (
        <div className={styles.controls}>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => changePage(-1)}
            disabled={pageNumber <= 1}
          >
            <ChevronLeft size={16} />
            <span>Previous</span>
          </Button>
          <span className={styles.pageDetails}>
            Page {pageNumber} of {numPages}
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => changePage(1)}
            disabled={pageNumber >= numPages}
          >
            <span>Next</span>
            <ChevronRight size={16} />
          </Button>
        </div>
      )}
    </div>
  );
}

PdfPageViewer.propTypes = {
  citation: PropTypes.shape({
    page: PropTypes.number.isRequired,
    snippet: PropTypes.string.isRequired,
  }),
  onClose: PropTypes.func.isRequired,
};
