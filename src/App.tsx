import { useState, useEffect } from 'react';
import { 
  Home, 
  MessageSquare, 
  Settings, 
  Heart, 
  Network,
  Users
 } from 'lucide-react';
import { ActiveTab, FamilyMember } from './types';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import UpdatesTab from './components/UpdatesTab';
import MessagesTab from './components/MessagesTab';
import FamilyTreeTab from './components/FamilyTreeTab';
import MembersTab from './components/MembersTab';
import GalleryTab from './components/GalleryTab';
import CalendarTab from './components/CalendarTab';
import MemorialTab from './components/MemorialTab';
import SettingsTab from './components/SettingsTab';
import RelationshipSetupWizard from './components/RelationshipSetupWizard';
import { initFirebaseSync, membersSync } from './lib/firebase';
import { DEFAULT_MEMBERS } from './data';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>(() => {
    const saved = localStorage.getItem('family_active_tab') as ActiveTab;
    return saved && ['updates', 'messages', 'tree', 'members', 'gallery', 'calendar', 'memorial', 'settings'].includes(saved)
      ? saved
      : 'updates';
  });

  const [searchQuery, setSearchQuery] = useState('');
  
  // Dynamically load family surname from settings
  const [familySurname, setFamilySurname] = useState('Nimmagadda');

  // Shared family members list
  const [members, setMembers] = useState<FamilyMember[]>(() => {
    const saved = localStorage.getItem('family_members_list');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Filter out the sample deceased ones so the user can add them themselves
          const cleanSaved = parsed.filter((m: any) => m.id !== 'mem-father' && m.id !== 'mem-grandpa' && m.id !== 'mem-grandma');
          // Also clean up references
          const withCleanLinks = cleanSaved.map((m: any) => {
            const updated = { ...m };
            if (updated.fatherId === 'mem-father' || updated.fatherId === 'mem-grandpa') delete updated.fatherId;
            if (updated.motherId === 'mem-father' || updated.motherId === 'mem-grandma') delete updated.motherId;
            if (updated.spouseId === 'mem-father' || updated.spouseId === 'mem-grandpa' || updated.spouseId === 'mem-grandma') delete updated.spouseId;
            return updated;
          });
          localStorage.setItem('family_members_list', JSON.stringify(withCleanLinks));
          return withCleanLinks;
        }
      } catch (e) {
        console.error(e);
      }
    }
    // Seed default members if none exist
    localStorage.setItem('family_members_list', JSON.stringify(DEFAULT_MEMBERS));
    return DEFAULT_MEMBERS;
  });

  // Logged in user state
  const [loggedInMemberId, setLoggedInMemberId] = useState<string>(() => {
    return localStorage.getItem('family_logged_in_member_id') || 'mem-1';
  });

  const handleSetLoggedInMemberId = (id: string) => {
    setLoggedInMemberId(id);
    localStorage.setItem('family_logged_in_member_id', id);
    window.dispatchEvent(new Event('family_logged_in_user_updated'));
  };

  const handleUpdateMembers = (newMembers: FamilyMember[] | ((prev: FamilyMember[]) => FamilyMember[])) => {
    setMembers(prev => {
      const next = typeof newMembers === 'function' ? newMembers(prev) : newMembers;
      localStorage.setItem('family_members_list', JSON.stringify(next));
      
      // Update remote firestore
      membersSync.updateRemote(next).catch(err => console.error("Firestore update error:", err));

      setTimeout(() => {
        window.dispatchEvent(new Event('family_members_updated'));
      }, 0);
      return next;
    });
  };

  const [isWizardOpen, setIsWizardOpen] = useState(false);

  // Initialize Firebase Synchronization on mount
  useEffect(() => {
    const cleanup = initFirebaseSync();
    return () => {
      cleanup();
    };
  }, []);

  useEffect(() => {
    localStorage.setItem('family_active_tab', activeTab);
  }, [activeTab]);

  useEffect(() => {
    const name = localStorage.getItem('family_settings_name');
    if (name) {
      setFamilySurname(name);
    }
  }, []);

  // Monitor storage events to keep the App component state in sync with Tab updates
  useEffect(() => {
    const syncState = () => {
      const savedMembers = localStorage.getItem('family_members_list');
      if (savedMembers) {
        try {
          const parsed = JSON.parse(savedMembers);
          if (Array.isArray(parsed)) {
            setMembers(parsed);
          }
        } catch (e) {
          console.error(e);
        }
      }
      const savedUser = localStorage.getItem('family_logged_in_member_id') || 'mem-1';
      setLoggedInMemberId(savedUser);

      // Also reload family name dynamically
      const name = localStorage.getItem('family_settings_name');
      if (name) {
        setFamilySurname(name);
      }
    };

    window.addEventListener('storage', syncState);
    window.addEventListener('family_members_updated', syncState);
    window.addEventListener('family_logged_in_user_updated', syncState);
    window.addEventListener('family_db_sync', syncState);
    
    // Invoke immediately on mount to process any early snapshot changes
    syncState();
    
    return () => {
      window.removeEventListener('storage', syncState);
      window.removeEventListener('family_members_updated', syncState);
      window.removeEventListener('family_logged_in_user_updated', syncState);
      window.removeEventListener('family_db_sync', syncState);
    };
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row text-slate-800">
      {/* 1. Sidebar Navigation (Hidden on Mobile, Visible on Desktop) */}
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />

      {/* 2. Main Content Frame */}
      <div className="flex-1 flex flex-col min-w-0 max-w-7xl mx-auto w-full">
        {/* Header (Handles responsive searching and mobile toggle) */}
        <Header 
          searchQuery={searchQuery} 
          setSearchQuery={setSearchQuery} 
          activeTab={activeTab} 
          setActiveTab={setActiveTab} 
          members={members}
          loggedInMemberId={loggedInMemberId}
          setLoggedInMemberId={handleSetLoggedInMemberId}
          onOpenWizard={() => setIsWizardOpen(true)}
        />

        {/* Dynamic Title with Family Surname */}
        <div className="px-6 pt-4 shrink-0 flex items-center justify-between">
          <span className="font-serif text-slate-900 font-extrabold text-sm border-l-4 border-amber-500 pl-2.5">
            {familySurname} Shared Portal
          </span>
        </div>

        {/* Tab Switch Viewport */}
        <main className="flex-1 px-6 py-6 overflow-y-auto max-w-5xl w-full mx-auto">
          {activeTab === 'updates' && (
            <UpdatesTab searchQuery={searchQuery} />
          )}

          {activeTab === 'messages' && (
            <MessagesTab searchQuery={searchQuery} />
          )}

          {activeTab === 'tree' && (
            <FamilyTreeTab 
              searchQuery={searchQuery} 
              members={members}
              onUpdateMembers={handleUpdateMembers}
              loggedInMemberId={loggedInMemberId}
            />
          )}

          {activeTab === 'members' && (
            <MembersTab 
              searchQuery={searchQuery} 
              members={members}
              onUpdateMembers={handleUpdateMembers}
            />
          )}

          {activeTab === 'gallery' && (
            <GalleryTab searchQuery={searchQuery} />
          )}

          {activeTab === 'calendar' && (
            <CalendarTab searchQuery={searchQuery} />
          )}

          {activeTab === 'memorial' && (
            <MemorialTab searchQuery={searchQuery} />
          )}

          {activeTab === 'settings' && (
            <SettingsTab />
          )}
        </main>
      </div>

      {/* 3. Mobile Navigation Bar (Fixed bottom footer, visible on screens < md) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200/80 px-4 py-2 flex justify-around items-center z-40 shadow-xl select-none">
        <button 
          onClick={() => setActiveTab('updates')}
          className={`flex flex-col items-center justify-center py-1 flex-1 transition-all ${
            activeTab === 'updates' ? 'text-amber-600 font-extrabold scale-105' : 'text-slate-400 font-bold'
          }`}
        >
          <Home className="w-4 h-4 mb-0.5" />
          <span className="text-[9px] font-sans">Feed</span>
        </button>

        <button 
          onClick={() => setActiveTab('messages')}
          className={`flex flex-col items-center justify-center py-1 flex-1 transition-all ${
            activeTab === 'messages' ? 'text-amber-600 font-extrabold scale-105' : 'text-slate-400 font-bold'
          }`}
        >
          <MessageSquare className="w-4 h-4 mb-0.5" />
          <span className="text-[9px] font-sans">Chat</span>
        </button>

        <button 
          onClick={() => setActiveTab('tree')}
          className={`flex flex-col items-center justify-center py-1 flex-1 transition-all ${
            activeTab === 'tree' ? 'text-amber-600 font-extrabold scale-105' : 'text-slate-400 font-bold'
          }`}
        >
          <Network className="w-4 h-4 mb-0.5" />
          <span className="text-[9px] font-sans">Tree</span>
        </button>

        <button 
          onClick={() => setActiveTab('members')}
          className={`flex flex-col items-center justify-center py-1 flex-1 transition-all ${
            activeTab === 'members' ? 'text-amber-600 font-extrabold scale-105' : 'text-slate-400 font-bold'
          }`}
        >
          <Users className="w-4 h-4 mb-0.5" />
          <span className="text-[9px] font-sans">Members</span>
        </button>

        <button 
          onClick={() => setActiveTab('memorial')}
          className={`flex flex-col items-center justify-center py-1 flex-1 transition-all ${
            activeTab === 'memorial' ? 'text-amber-600 font-extrabold scale-105' : 'text-slate-400 font-bold'
          }`}
        >
          <Heart className="w-4 h-4 mb-0.5" />
          <span className="text-[9px] font-sans">Memories</span>
        </button>

        <button 
          onClick={() => setActiveTab('settings')}
          className={`flex flex-col items-center justify-center py-1 flex-1 transition-all ${
            activeTab === 'settings' ? 'text-amber-600 font-extrabold scale-105' : 'text-slate-400 font-bold'
          }`}
        >
          <Settings className="w-4 h-4 mb-0.5" />
          <span className="text-[9px] font-sans">Settings</span>
        </button>
      </nav>

      {/* Relationship Configuration Setup Wizard */}
      <RelationshipSetupWizard
        members={members}
        onUpdateMembers={handleUpdateMembers}
        loggedInMemberId={loggedInMemberId}
        isOpen={isWizardOpen}
        onClose={() => setIsWizardOpen(false)}
      />
    </div>
  );
}
