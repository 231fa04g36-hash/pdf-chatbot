import { useNavigate } from 'react-router-dom';
import { UploadCloud, MessageSquare, CheckSquare, FileText, PlayCircle } from 'lucide-react';
import PropTypes from 'prop-types';
import Button from '../../components/shared/Button/Button';
import styles from './LandingPage.module.css';

function GithubIcon({ size = 20, ...props }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      stroke="currentColor"
      strokeWidth="2"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22" />
    </svg>
  );
}

GithubIcon.propTypes = {
  size: PropTypes.number,
};

function LinkedinIcon({ size = 20, ...props }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      stroke="currentColor"
      strokeWidth="2"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect x="2" y="9" width="4" height="12" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  );
}

LinkedinIcon.propTypes = {
  size: PropTypes.number,
};

export default function LandingPage() {
  const navigate = useNavigate();

  const handleTryDemo = () => {
    navigate('/app');
  };

  return (
    <div className={styles.page}>
      {/* Sticky Header */}
      <header className={styles.header}>
        <div className={`${styles.container} ${styles.nav}`}>
          <a href="/" className={styles.logo}>
            <FileText className={styles.logoIcon} size={28} />
            <span>PDF Chatbot</span>
          </a>
          <Button variant="secondary" size="sm" onClick={handleTryDemo}>
            Try the Demo
          </Button>
        </div>
      </header>

      <main className={styles.main}>
        {/* Hero Section */}
        <section className={`${styles.container} ${styles.hero}`}>
          <h1 className={styles.headline}>
            Chat with any PDF — get grounded, cited answers instantly
          </h1>
          <p className={styles.subheadline}>
            Upload complex technical documentation, textbooks, or research papers and query them
            interactively. Powered by Retrieval-Augmented Generation (RAG).
          </p>
          <div className={styles.ctaGroup}>
            <Button variant="primary" size="lg" onClick={handleTryDemo}>
              Try the Demo
            </Button>
            <a
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              className={styles.githubLink}
            >
              <GithubIcon size={20} />
              <span>View on GitHub</span>
            </a>
          </div>
        </section>

        {/* 3-Step Features Section */}
        <section className={styles.featuresSection}>
          <div className={styles.container}>
            <div className={styles.featuresGrid}>
              <div className={styles.featureCard}>
                <div className={styles.featureIcon}>
                  <UploadCloud size={24} />
                </div>
                <h3 className={styles.featureTitle}>1. Upload</h3>
                <p className={styles.featureDesc}>
                  Drag and drop your PDF file. The document is parsed, chunked, and embedded into a
                  local database.
                </p>
              </div>

              <div className={styles.featureCard}>
                <div className={styles.featureIcon}>
                  <MessageSquare size={24} />
                </div>
                <h3 className={styles.featureTitle}>2. Ask</h3>
                <p className={styles.featureDesc}>
                  Query the LLM using natural language. The system searches for relevant text
                  snippets from the file.
                </p>
              </div>

              <div className={styles.featureCard}>
                <div className={styles.featureIcon}>
                  <CheckSquare size={24} />
                </div>
                <h3 className={styles.featureTitle}>3. Get Cited Answers</h3>
                <p className={styles.featureDesc}>
                  Receive responses grounded in your document. Review inline citations to verify
                  claims instantly.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Tech Stack Badges Row */}
        <section className={styles.badgesSection}>
          <div className={styles.container}>
            <h4 className={styles.badgesTitle}>Powered by Open Source AI</h4>
            <div className={styles.badgesGrid}>
              <div className={styles.badge}>React 18</div>
              <div className={styles.badge}>FastAPI</div>
              <div className={styles.badge}>LangChain</div>
              <div className={styles.badge}>ChromaDB</div>
            </div>
          </div>
        </section>

        {/* Explainer (How it Works) */}
        <section className={styles.explainerSection}>
          <div className={styles.container}>
            <h2 className={styles.explainerTitle}>How it works under the hood</h2>
            <div className={styles.explainerGrid}>
              <div className={styles.explainerText}>
                <p className={styles.explainerParagraph}>
                  Traditional LLMs often hallucinate when asked details about specific documents.
                  This project implements
                  <strong> Retrieval-Augmented Generation (RAG)</strong> to solve this.
                </p>
                <p className={styles.explainerParagraph}>
                  When you upload a PDF, its pages are read and split into overlapping textual
                  chunks. These chunks are transformed into high-dimensional mathematical vector
                  embeddings and indexed in <strong>ChromaDB</strong>.
                </p>
                <p className={styles.explainerParagraph}>
                  Upon querying, your question is embedded similarly. We perform a semantic search
                  to fetch the top-matching chunks and supply them to the LLM context, ensuring
                  answers are strictly grounded and cited.
                </p>
              </div>
              <div className={styles.diagramContainer}>
                <div className={styles.diagramRow}>
                  <div className={styles.diagramBlock}>PDF Upload</div>
                  <div className={styles.diagramArrow}>&rarr;</div>
                  <div className={styles.diagramBlock}>Text Chunking</div>
                </div>
                <div className={styles.diagramRow}>
                  <div className={styles.diagramBlock}>Vector Embeddings</div>
                  <div className={styles.diagramArrow}>&rarr;</div>
                  <div className={styles.diagramBlock}>ChromaDB Storage</div>
                </div>
                <div className={styles.diagramRow}>
                  <div className={styles.diagramBlock}>Semantic Context Retrieval</div>
                  <div className={styles.diagramArrow}>&rarr;</div>
                  <div className={styles.diagramBlock}>Grounded LLM Answer</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Demo Showcase Video Placeholder */}
        <section className={styles.demoSection}>
          <div className={styles.container}>
            <h2 className={styles.explainerTitle}>See it in action</h2>
            <div className={styles.demoCard}>
              <div className={styles.demoPlaceholder}>
                <PlayCircle className={styles.demoPlaceholderIcon} size={48} />
                <p>Interactive Video Demo Placeholder</p>
                <span style={{ fontSize: 'var(--font-size-sm)', opacity: 0.7 }}>
                  Demo video showcasing PDF upload, chat interaction, and cited sources panel.
                </span>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className={styles.footer}>
        <div className={`${styles.container} ${styles.footerContent}`}>
          <span>Built by Keshav E. Singh</span>
          <div className={styles.footerLinks}>
            <a
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              className={styles.footerLink}
            >
              <GithubIcon size={18} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
              GitHub
            </a>
            <a
              href="https://linkedin.com"
              target="_blank"
              rel="noopener noreferrer"
              className={styles.footerLink}
            >
              <LinkedinIcon size={18} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
              LinkedIn
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
