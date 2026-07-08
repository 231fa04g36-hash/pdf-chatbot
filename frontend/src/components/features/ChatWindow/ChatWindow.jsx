import { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { Send, Copy, RotateCcw, HelpCircle, AlertOctagon, ArrowDown } from 'lucide-react';
import { useChatStore } from '../../../stores/chatStore';
import { useChatStream } from '../../../hooks/useChatStream';
import { showSuccessToast } from '../../../utils/toast';
import Avatar from '../../shared/Avatar/Avatar';
import Button from '../../shared/Button/Button';
import SourceCitation from '../../chat/SourceCitation/SourceCitation';
import styles from './ChatWindow.module.css';

const SUGGESTIONS = [
  'How does Retrieval-Augmented Generation (RAG) work?',
  'How does anonymous session mapping and linking work?',
  'What are vector databases and how is ChromaDB used?',
];

export default function ChatWindow() {
  const { messages, isStreaming, setMessages, clearMessages } = useChatStore();
  const { streamChat } = useChatStream();

  const [inputVal, setInputVal] = useState('');
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [isScrolledUp, setIsScrolledUp] = useState(false);
  const [devErrorType, setDevErrorType] = useState('none');

  const scrollContainerRef = useRef(null);
  const textareaRef = useRef(null);

  const isMock = import.meta.env.VITE_USE_MOCK_API === 'true';

  // Auto-scroll logic to stay aligned at the bottom
  const scrollToBottom = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
    }
  };

  useEffect(() => {
    if (!isScrolledUp) {
      scrollToBottom();
    }
  }, [messages, isStreaming, isScrolledUp]);

  // Track scrolling actions to enable scroll locking
  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const isAtBottom = el.scrollHeight - el.scrollTop <= el.clientHeight + 60;
    setIsScrolledUp(!isAtBottom);
  };

  const handleSend = async (textToSend) => {
    const text = textToSend || inputVal;
    if (!text.trim() || isStreaming) return;

    setInputVal('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }

    setIsScrolledUp(false);
    await streamChat(text, devErrorType !== 'none' ? devErrorType : null);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleTextareaInput = (e) => {
    e.target.style.height = 'auto';
    e.target.style.height = `${e.target.scrollHeight}px`;
  };

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text);
    showSuccessToast('Response copied to clipboard!');
  };

  const handleRegenerate = () => {
    if (messages.length < 2) return;
    const lastMsg = messages[messages.length - 1];
    const prevMsg = messages[messages.length - 2];

    if (lastMsg.role === 'assistant' && prevMsg.role === 'user') {
      const messagesClone = messages.slice(0, messages.length - 2);
      setMessages(messagesClone);
      setIsScrolledUp(false);
      streamChat(prevMsg.content, devErrorType !== 'none' ? devErrorType : null);
    }
  };

  return (
    <div className={styles.chatContainer}>
      {/* Scrollable message feed */}
      <div className={styles.messagesList} ref={scrollContainerRef} onScroll={handleScroll}>
        {messages.length === 0 ? (
          <div className={styles.emptyState}>
            <div className={styles.emptyTitle}>Ask anything about your PDF</div>
            <div className={styles.emptySub}>
              Select a suggested question below or input your own query to start parsing data.
            </div>
            <div className={styles.suggestionsGrid}>
              {SUGGESTIONS.map((s, idx) => (
                <button
                  key={idx}
                  type="button"
                  className={styles.suggestionChip}
                  onClick={() => handleSend(s)}
                  disabled={isStreaming}
                >
                  <span>{s}</span>
                  <HelpCircle size={16} style={{ opacity: 0.6 }} />
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg, index) => {
            const isUser = msg.role === 'user';
            const isLast = index === messages.length - 1;

            if (msg.isError) {
              return (
                <div key={msg.id} className={styles.errorBubble}>
                  <div className={styles.errorHeader}>
                    <AlertOctagon size={18} />
                    <span>Error ({msg.errorType})</span>
                  </div>
                  <div className={styles.errorContent}>{msg.content}</div>
                  <div style={{ alignSelf: 'flex-start' }}>
                    <Button variant="danger" size="sm" onClick={handleRegenerate}>
                      <RotateCcw size={14} style={{ marginRight: '6px' }} />
                      Retry Request
                    </Button>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={msg.id}
                className={`${styles.messageRow} ${isUser ? styles.userRow : styles.assistantRow}`}
              >
                {!isUser && <Avatar name="AI" variant="assistant" size="sm" />}
                <div
                  className={`${styles.messageBubble} ${isUser ? styles.userBubble : styles.assistantBubble}`}
                >
                  {isUser ? (
                    <div style={{ whiteSpace: 'pre-wrap' }}>{msg.content}</div>
                  ) : msg.content === '' && isStreaming && isLast ? (
                    <div className={styles.typingIndicator}>
                      <div className={styles.typingDot} />
                      <div className={styles.typingDot} />
                      <div className={styles.typingDot} />
                    </div>
                  ) : (
                    <div>
                      <ReactMarkdown>{msg.content}</ReactMarkdown>

                      {/* Display page citation pills */}
                      <SourceCitation citations={msg.citations || []} />

                      {/* Floating actions on hover */}
                      <div className={styles.bubbleActions}>
                        <button
                          type="button"
                          className={styles.actionIconBtn}
                          onClick={() => handleCopy(msg.content)}
                          title="Copy Answer"
                        >
                          <Copy size={14} />
                        </button>
                        {isLast && !isStreaming && (
                          <button
                            type="button"
                            className={styles.actionTextBtn}
                            onClick={handleRegenerate}
                            title="Regenerate Response"
                          >
                            <RotateCcw size={12} />
                            <span>Regenerate</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
                {isUser && <Avatar name="User" variant="user" size="sm" />}
              </div>
            );
          })
        )}
      </div>

      {/* Floating Jump to latest scroll indicator */}
      {isScrolledUp && isStreaming && (
        <button type="button" className={styles.jumpBtn} onClick={scrollToBottom}>
          <ArrowDown size={14} />
          <span>Jump to latest</span>
        </button>
      )}

      {/* Bottom Pinned Input panel */}
      <div className={styles.inputPanel}>
        <div className={`${styles.inputWrapper} ${isInputFocused ? styles.inputWrapperFocus : ''}`}>
          <textarea
            ref={textareaRef}
            rows={1}
            className={styles.textarea}
            placeholder={isStreaming ? 'AI is generating...' : 'Ask a question...'}
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            onKeyDown={handleKeyDown}
            onInput={handleTextareaInput}
            onFocus={() => setIsInputFocused(true)}
            onBlur={() => setIsInputFocused(false)}
            disabled={isStreaming}
          />
          <button
            type="button"
            className={styles.sendBtn}
            onClick={() => handleSend()}
            disabled={!inputVal.trim() || isStreaming}
            aria-label="Send message"
          >
            <Send size={16} />
          </button>
        </div>

        {/* Mock Mode Diagnostic dropdown */}
        {isMock && !isStreaming && (
          <div className={styles.devPanel}>
            <span>[Dev Only] Simulated LLM Outcome:</span>
            <select
              className={styles.devSelect}
              value={devErrorType}
              onChange={(e) => setDevErrorType(e.target.value)}
            >
              <option value="none">Standard API Stream Success</option>
              <option value="rate_limit">Simulate Rate Limit Failure</option>
              <option value="timeout">Simulate Timeout Failure</option>
              <option value="server_error">Simulate Server Failure</option>
            </select>
            <button
              type="button"
              onClick={clearMessages}
              style={{
                marginLeft: 'auto',
                background: 'transparent',
                border: 'none',
                color: 'var(--color-danger)',
                cursor: 'pointer',
              }}
            >
              Clear Conversation History
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
