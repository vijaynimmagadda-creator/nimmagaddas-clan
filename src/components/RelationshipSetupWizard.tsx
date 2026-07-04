import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Check, 
  ChevronRight, 
  ChevronLeft, 
  Sparkles, 
  X, 
  ArrowRight
} from 'lucide-react';
import { FamilyMember } from '../types';

interface RelationshipSetupWizardProps {
  members: FamilyMember[];
  onUpdateMembers: (updatedMembers: FamilyMember[]) => void;
  loggedInMemberId: string;
  isOpen?: boolean;
  onClose?: () => void;
}

const RELATION_OPTIONS = [
  { value: 'Mother', label: 'Mother', desc: 'Your biological or adoptive mother', icon: '👩' },
  { value: 'Father', label: 'Father', desc: 'Your biological or adoptive father', icon: '👨' },
  { value: 'Spouse', label: 'Spouse', desc: 'Your husband, wife, or partner', icon: '💍' },
  { value: 'Brother', label: 'Brother', desc: 'Your sibling', icon: '👦' },
  { value: 'Sister', label: 'Sister', desc: 'Your sibling', icon: '👧' },
  { value: 'Son', label: 'Son', desc: 'Your male child', icon: '👶' },
  { value: 'Daughter', label: 'Daughter', desc: 'Your female child', icon: '👶' },
  { value: 'Grandson', label: 'Grandson', desc: 'Child of your son or daughter', icon: '👦' },
  { value: 'Granddaughter', label: 'Granddaughter', desc: 'Child of your son or daughter', icon: '👧' },
  { value: 'Uncle', label: 'Uncle', desc: 'Brother of parent or aunt\'s spouse', icon: '👴' },
  { value: 'Aunt', label: 'Aunt', desc: 'Sister of parent or uncle\'s spouse', icon: '👵' },
  { value: 'Cousin', label: 'Cousin', desc: 'Child of your uncle or aunt', icon: '🧑‍🤝‍🧑' },
  { value: 'Grandfather', label: 'Grandfather', desc: 'Father of your parent', icon: '👴' },
  { value: 'Grandmother', label: 'Grandmother', desc: 'Mother of your parent', icon: '👵' },
  { value: 'Great Grandfather', label: 'Great Grandfather', desc: 'Father of your grandparent', icon: '🏛️' },
  { value: 'Great Grandmother', label: 'Great Grandmother', desc: 'Mother of your grandparent', icon: '🏛️' },
  { value: 'Other', label: 'Custom...', desc: 'Custom relation, step-relation, etc.', icon: '🏷️' }
];

export default function RelationshipSetupWizard({
  members,
  onUpdateMembers,
  loggedInMemberId,
  isOpen = false,
  onClose
}: RelationshipSetupWizardProps) {
  const [showWizard, setShowWizard] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [customRelationText, setCustomRelationText] = useState('');
  const [selectedRelation, setSelectedRelation] = useState<string | null>(null);
  
  // Track relationship configurations for the current wizard session
  const [sessionRelations, setSessionRelations] = useState<Record<string, string>>({});

  const loggedInMember = members.find(m => m.id === loggedInMemberId);
  
  // Other members that we need to set relations with
  const otherMembers = members.filter(m => m.id !== loggedInMemberId);

  // Check if onboarding is needed
  useEffect(() => {
    if (isOpen) {
      setShowWizard(true);
      setCurrentStep(0);
      loadExistingRelations();
      return;
    }

    if (!loggedInMemberId) return;

    const onboardingCompleted = localStorage.getItem(`family_onboarding_completed_${loggedInMemberId}`);
    if (onboardingCompleted !== 'true' && otherMembers.length > 0) {
      setShowWizard(true);
      setCurrentStep(0);
      loadExistingRelations();
    }
  }, [loggedInMemberId, isOpen, members.length]);

  const loadExistingRelations = () => {
    try {
      const savedCustom = localStorage.getItem(`family_custom_relations_${loggedInMemberId}`);
      if (savedCustom) {
        setSessionRelations(JSON.parse(savedCustom));
      } else {
        // Fallback: build initial map from existing structural relations
        const initialMap: Record<string, string> = {};
        otherMembers.forEach(m => {
          if (loggedInMember?.motherId === m.id) initialMap[m.id] = 'Mother';
          else if (loggedInMember?.fatherId === m.id) initialMap[m.id] = 'Father';
          else if (loggedInMember?.spouseId === m.id || m.spouseId === loggedInMemberId) initialMap[m.id] = 'Spouse';
          else if (m.fatherId === loggedInMemberId || m.motherId === loggedInMemberId) {
            initialMap[m.id] = m.relation === 'Daughter' ? 'Daughter' : 'Son';
          } else {
            initialMap[m.id] = m.relation;
          }
        });
        setSessionRelations(initialMap);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const currentTarget = otherMembers[currentStep];

  // Set the default or selected value when target member changes
  useEffect(() => {
    if (currentTarget) {
      const existing = sessionRelations[currentTarget.id] || '';
      setSelectedRelation(existing);
      
      const isCustomOption = !RELATION_OPTIONS.some(o => o.value === existing) && existing !== '';
      if (isCustomOption) {
        setSelectedRelation('Other');
        setCustomRelationText(existing);
      } else {
        setCustomRelationText('');
      }
    }
  }, [currentStep, currentTarget, sessionRelations]);

  if (!showWizard || !loggedInMember || otherMembers.length === 0) {
    return null;
  }

  const handleSelectRelation = (value: string) => {
    setSelectedRelation(value);
    if (value !== 'Other') {
      setCustomRelationText('');
    }
  };

  const handleNext = () => {
    if (!currentTarget) return;

    let finalRelationValue = selectedRelation || 'Other';
    if (selectedRelation === 'Other') {
      finalRelationValue = customRelationText.trim() || 'Other';
    }

    // 1. Update session map state
    const updatedSession = { ...sessionRelations, [currentTarget.id]: finalRelationValue };
    setSessionRelations(updatedSession);
    localStorage.setItem(`family_custom_relations_${loggedInMemberId}`, JSON.stringify(updatedSession));

    // 2. Structurally link the family members in the main tree where appropriate!
    const updatedMembersList = members.map(m => {
      // Create a shallow copy to modify
      const updated = { ...m };
      
      // Update loggedInMember's direct parent/spouse configurations
      if (updated.id === loggedInMemberId) {
        if (finalRelationValue === 'Mother') {
          updated.motherId = currentTarget.id;
        } else if (finalRelationValue === 'Father') {
          updated.fatherId = currentTarget.id;
        } else if (finalRelationValue === 'Spouse') {
          updated.spouseId = currentTarget.id;
        } else {
          // Clear if they chose something else but was mother/father/spouse before
          if (updated.motherId === currentTarget.id) delete updated.motherId;
          if (updated.fatherId === currentTarget.id) delete updated.fatherId;
          if (updated.spouseId === currentTarget.id) delete updated.spouseId;
        }
      }

      // Update current target's connections relative to loggedInMember
      if (updated.id === currentTarget.id) {
        if (finalRelationValue === 'Spouse') {
          updated.spouseId = loggedInMemberId;
        } else if (finalRelationValue === 'Son' || finalRelationValue === 'Daughter') {
          const loggedInGender = loggedInMember.relation === 'Mother' ? 'female' : 'male';
          if (loggedInGender === 'female') {
            updated.motherId = loggedInMemberId;
          } else {
            updated.fatherId = loggedInMemberId;
          }
        } else if (finalRelationValue === 'Brother' || finalRelationValue === 'Sister') {
          // Sibling link: share mother and father if logged-in user has them set
          if (loggedInMember.motherId) updated.motherId = loggedInMember.motherId;
          if (loggedInMember.fatherId) updated.fatherId = loggedInMember.fatherId;
        } else {
          // Clean up reciprocal spouse link
          if (updated.spouseId === loggedInMemberId) delete updated.spouseId;
          if (updated.motherId === loggedInMemberId) delete updated.motherId;
          if (updated.fatherId === loggedInMemberId) delete updated.fatherId;
        }
      }

      return updated;
    });

    onUpdateMembers(updatedMembersList);

    // 3. Move forward or complete
    if (currentStep < otherMembers.length - 1) {
      setCurrentStep(prev => prev + 1);
    } else {
      handleComplete();
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const handleSkipAll = () => {
    handleComplete();
  };

  const handleComplete = () => {
    localStorage.setItem(`family_onboarding_completed_${loggedInMemberId}`, 'true');
    setShowWizard(false);
    if (onClose) onClose();
  };

  const progressPercentage = ((currentStep + 1) / otherMembers.length) * 100;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full overflow-hidden flex flex-col border border-slate-100 max-h-[90vh]"
      >
        {/* Header banner */}
        <div className="bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 px-6 py-6 text-white relative shrink-0">
          <button 
            onClick={handleSkipAll}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer transition-colors"
            title="Skip Onboarding"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-white/10 rounded-xl">
              <Sparkles className="w-5 h-5 text-amber-100 animate-pulse" />
            </div>
            <div>
              <span className="font-sans text-[10px] uppercase font-extrabold tracking-widest text-amber-200">
                Connection Configurator
              </span>
              <h2 className="font-serif text-lg md:text-xl font-black">
                How are you connected to the family?
              </h2>
            </div>
          </div>

          <p className="font-sans text-xs text-amber-50/95 mt-2 max-w-xl leading-relaxed">
            Welcome, <strong className="text-white font-bold">{loggedInMember.name}</strong>! Let's tailor the family tree and registry relationships specifically for you. Tell us who each member is to you.
          </p>

          {/* Progress Indicator */}
          <div className="mt-4">
            <div className="flex justify-between items-center text-[10px] font-bold text-amber-100 mb-1.5 uppercase tracking-wider">
              <span>Step {currentStep + 1} of {otherMembers.length} — {currentTarget?.name}</span>
              <span>{Math.round(progressPercentage)}% Complete</span>
            </div>
            <div className="w-full bg-black/15 h-2 rounded-full overflow-hidden">
              <div 
                className="bg-white h-full transition-all duration-300 ease-out"
                style={{ width: `${progressPercentage}%` }}
              />
            </div>
          </div>
        </div>

        {/* Dynamic Interactive Body */}
        <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentTarget.id}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              {/* Target Profile Card */}
              <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-amber-100 border-2 border-amber-500/20 flex items-center justify-center font-serif text-amber-800 text-lg font-black shrink-0 shadow-sm overflow-hidden select-none">
                  {currentTarget.avatar ? (
                    <img 
                      src={currentTarget.avatar} 
                      alt={currentTarget.name} 
                      className="w-full h-full object-cover" 
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    currentTarget.name.charAt(0)
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-sans font-bold text-slate-800 text-base leading-tight">
                    {currentTarget.name}
                  </h3>
                  <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-slate-500 font-medium">
                    {currentTarget.location && (
                      <span className="bg-slate-200/50 px-2 py-0.5 rounded-md truncate">
                        📍 {currentTarget.location}
                      </span>
                    )}
                    {currentTarget.birthYear && (
                      <span className="bg-slate-200/50 px-2 py-0.5 rounded-md shrink-0">
                        🎂 Born {currentTarget.birthYear}
                      </span>
                    )}
                    <span className="text-slate-400 font-semibold shrink-0">
                      (Base: {currentTarget.relation})
                    </span>
                  </div>
                </div>
              </div>

              {/* Central Question */}
              <div className="text-center md:text-left space-y-1">
                <label className="block font-sans text-xs text-amber-600 font-black uppercase tracking-widest">
                  Relation Assignment
                </label>
                <p className="font-serif text-slate-900 font-black text-xl leading-tight">
                  What is <span className="text-amber-600">{currentTarget.name}</span> to you?
                </p>
                <p className="font-sans text-xs text-slate-400">
                  Select how they are related from your perspective (<span className="font-bold">{loggedInMember.name}</span>).
                </p>
              </div>

              {/* Relationship Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {RELATION_OPTIONS.map((option) => {
                  const isSelected = selectedRelation === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => handleSelectRelation(option.value)}
                      className={`text-left p-3 rounded-xl border transition-all cursor-pointer flex items-center gap-2.5 group relative ${
                        isSelected 
                          ? 'bg-amber-500/10 border-amber-500 text-amber-950 ring-1 ring-amber-500/20' 
                          : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="text-lg shrink-0 select-none">{option.icon}</span>
                      <div className="min-w-0">
                        <p className="font-sans text-xs font-black truncate">{option.label}</p>
                        <p className="font-sans text-[9px] text-slate-400 truncate leading-none mt-0.5" title={option.desc}>
                          {option.desc}
                        </p>
                      </div>
                      
                      {isSelected && (
                        <div className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 bg-amber-500 rounded-full flex items-center justify-center shadow-sm">
                          <Check className="w-2.5 h-2.5 text-white" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Custom Relation input panel */}
              <AnimatePresence>
                {selectedRelation === 'Other' && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="bg-amber-500/5 border border-amber-500/20 rounded-2xl p-4 space-y-2.5">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs">🏷️</span>
                        <label className="block font-sans text-[10px] text-amber-800 font-bold uppercase tracking-wider">
                          Type Custom Relation / Description
                        </label>
                      </div>
                      <input
                        type="text"
                        value={customRelationText}
                        onChange={(e) => setCustomRelationText(e.target.value)}
                        placeholder="e.g. Brother-in-law, Cousin's Husband, Family Elder, etc."
                        className="w-full px-4 py-2.5 rounded-xl border border-amber-500/30 bg-white font-sans text-xs outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500/20 text-slate-800 shadow-inner"
                        maxLength={40}
                      />
                      <p className="font-sans text-[10px] text-amber-700/85">
                        💡 Specify any relation name. This label will be custom-rendered for you on their profiles, cards, and tree node descriptions.
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Footer actions */}
        <div className="bg-slate-50 px-6 py-4 border-t border-slate-100 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={handlePrev}
            disabled={currentStep === 0}
            className={`flex items-center gap-1.5 font-sans text-xs font-bold px-4 py-2 rounded-xl border transition-all ${
              currentStep === 0 
                ? 'border-slate-200/60 bg-transparent text-slate-300 cursor-not-allowed' 
                : 'border-slate-200 bg-white hover:bg-slate-100 text-slate-600 cursor-pointer'
            }`}
          >
            <ChevronLeft className="w-4 h-4" />
            Previous
          </button>

          <button
            type="button"
            onClick={handleSkipAll}
            className="font-sans text-xs text-slate-400 hover:text-slate-600 cursor-pointer font-bold px-4 py-2 rounded-xl hover:bg-slate-100 transition-all"
          >
            Skip Configurator
          </button>

          <button
            type="button"
            onClick={handleNext}
            className="flex items-center gap-1.5 bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-white px-5 py-2.5 rounded-xl font-sans text-xs font-black shadow-md shadow-amber-500/10 cursor-pointer transition-all"
          >
            {currentStep < otherMembers.length - 1 ? (
              <>
                Next Member
                <ChevronRight className="w-4 h-4" />
              </>
            ) : (
              <>
                Finish Setup
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
