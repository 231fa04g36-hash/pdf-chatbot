import { useState, useEffect } from 'react';
import { Outlet, useParams, useNavigate } from 'react-router-dom';
import { useConversationStore } from '../../../stores/conversationStore';
import { useAuth } from '../../../contexts/AuthContext';
import { useChatStore } from '../../../stores/chatStore';
import * as conversationService from '../../../services/conversationService';
import { showErrorToast } from '../../../utils/toast';
import PdfPageViewer from '../../pdf-viewer/PdfPageViewer/PdfPageViewer';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import styles from './AppLayout.module.css';

export default function AppLayout() {
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { user, isAnonymous } = useAuth();
  const { setMessages, clearMessages } = useChatStore();
  const {
    activeCitation,
    setActiveCitation,
    setConversations,
    setConversationsLoading,
    setActiveConversationId,
  } = useConversationStore();

  // 1. Fetch conversations list when authenticated user signs in
  useEffect(() => {
    if (isAnonymous) {
      setConversations([]);
      return;
    }

    const fetchConvs = async () => {
      setConversationsLoading(true);
      try {
        const convList = await conversationService.getConversations();
        setConversations(convList);
      } catch (err) {
        console.error(err);
        showErrorToast('Failed to load conversations');
      } finally {
        setConversationsLoading(false);
      }
    };

    fetchConvs();
  }, [user, isAnonymous, setConversations, setConversationsLoading]);

  // 2. Synchronize active conversation messages when URL param shifts
  useEffect(() => {
    if (!conversationId) {
      setActiveConversationId(null);
      clearMessages();
      return;
    }

    const loadMessages = async () => {
      setActiveConversationId(conversationId);
      try {
        const msgs = await conversationService.getMessages(conversationId);
        setMessages(msgs);
      } catch (err) {
        console.error(err);
        showErrorToast('Failed to load conversation history');
        navigate('/app');
      }
    };

    loadMessages();
  }, [conversationId, setActiveConversationId, clearMessages, setMessages, navigate]);

  const toggleSidebar = () => {
    setIsSidebarOpen((prev) => !prev);
  };

  const closeSidebar = () => {
    setIsSidebarOpen(false);
  };

  const closeDrawer = () => {
    setActiveCitation(null);
  };

  return (
    <div className={styles.layout}>
      {/* Sidebar overlay backdrop for mobile */}
      {isSidebarOpen ? <div className={styles.backdrop} onClick={closeSidebar} /> : null}

      {/* Collapsible Sidebar */}
      <Sidebar isOpen={isSidebarOpen} onClose={closeSidebar} />

      {/* Main Content Area */}
      <div className={styles.mainPanel}>
        <TopBar onToggleSidebar={toggleSidebar} />
        <div className={styles.contentWrapper}>
          <Outlet />
        </div>
      </div>

      {/* Side Citation Viewer Drawer */}
      {activeCitation ? (
        <>
          <div className={styles.drawerBackdrop} onClick={closeDrawer} />
          <div className={styles.drawer}>
            <PdfPageViewer citation={activeCitation} onClose={closeDrawer} />
          </div>
        </>
      ) : null}
    </div>
  );
}
