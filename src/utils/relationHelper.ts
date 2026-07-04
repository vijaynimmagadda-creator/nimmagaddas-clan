import { FamilyMember } from '../types';

export function getGender(member: FamilyMember): 'male' | 'female' | 'unknown' {
  const rel = member.relation;
  if (['Father', 'Brother', 'Son', 'Grandson', 'Uncle', 'Grandfather', 'Great Grandfather'].includes(rel)) {
    return 'male';
  }
  if (['Mother', 'Sister', 'Daughter', 'Granddaughter', 'Aunt', 'Grandmother', 'Great Grandmother'].includes(rel)) {
    return 'female';
  }
  
  // Try to infer from name if relation is Self or Spouse
  const nameLower = member.name.toLowerCase();
  if (nameLower.includes('amma') || nameLower.includes('sita') || nameLower.includes('priya') || nameLower.includes('grandmother')) {
    return 'female';
  }
  if (nameLower.includes('vijay') || nameLower.includes('suresh') || nameLower.includes('vikram') || nameLower.includes('grandfather')) {
    return 'male';
  }

  return 'unknown';
}

export function areSiblings(m1: FamilyMember, m2: FamilyMember): boolean {
  if (m1.id === m2.id) return false;
  const sharedFather = m1.fatherId && m1.fatherId === m2.fatherId;
  const sharedMother = m1.motherId && m1.motherId === m2.motherId;
  return !!(sharedFather || sharedMother);
}

export function calculateRelativeRelation(
  target: FamilyMember,
  loggedIn: FamilyMember,
  allMembers: FamilyMember[]
): string {
  if (target.id === loggedIn.id) {
    return 'Self (You)';
  }

  // 0. Check custom user-selected relationship overrides
  try {
    const savedCustom = localStorage.getItem(`family_custom_relations_${loggedIn.id}`);
    if (savedCustom) {
      const customMap = JSON.parse(savedCustom);
      if (customMap[target.id]) {
        return customMap[target.id];
      }
    }
  } catch (err) {
    console.error('Error loading custom relation override:', err);
  }

  // 1. Spouse
  if (target.spouseId === loggedIn.id || loggedIn.spouseId === target.id) {
    const gender = getGender(target);
    return gender === 'male' ? 'Husband' : gender === 'female' ? 'Wife' : 'Spouse';
  }

  // 2. Parents
  if (loggedIn.fatherId === target.id) return 'Father';
  if (loggedIn.motherId === target.id) return 'Mother';

  // 3. Children
  if (target.fatherId === loggedIn.id || target.motherId === loggedIn.id) {
    const gender = getGender(target);
    return gender === 'male' ? 'Son' : gender === 'female' ? 'Daughter' : 'Child';
  }

  // 4. Siblings
  if (areSiblings(target, loggedIn)) {
    const gender = getGender(target);
    return gender === 'male' ? 'Brother' : gender === 'female' ? 'Sister' : 'Sibling';
  }

  // 5. Grandparents
  const loggedInFather = allMembers.find(m => m.id === loggedIn.fatherId);
  const loggedInMother = allMembers.find(m => m.id === loggedIn.motherId);

  if (
    (loggedInFather && (loggedInFather.fatherId === target.id || loggedInFather.motherId === target.id)) ||
    (loggedInMother && (loggedInMother.fatherId === target.id || loggedInMother.motherId === target.id))
  ) {
    const gender = getGender(target);
    const side = (loggedInFather && (loggedInFather.fatherId === target.id || loggedInFather.motherId === target.id)) ? 'Paternal' : 'Maternal';
    const relName = gender === 'male' ? 'Grandfather' : gender === 'female' ? 'Grandmother' : 'Grandparent';
    return `${relName} (${side})`;
  }

  // 6. Great Grandparents
  if (loggedInFather) {
    const paternalGF = allMembers.find(m => m.id === loggedInFather.fatherId);
    const paternalGM = allMembers.find(m => m.id === loggedInFather.motherId);
    if (
      (paternalGF && (paternalGF.fatherId === target.id || paternalGF.motherId === target.id)) ||
      (paternalGM && (paternalGM.fatherId === target.id || paternalGM.motherId === target.id))
    ) {
      const gender = getGender(target);
      return gender === 'male' ? 'Great-Grandfather' : gender === 'female' ? 'Great-Grandmother' : 'Great-Grandparent';
    }
  }
  if (loggedInMother) {
    const maternalGF = allMembers.find(m => m.id === loggedInMother.fatherId);
    const maternalGM = allMembers.find(m => m.id === loggedInMother.motherId);
    if (
      (maternalGF && (maternalGF.fatherId === target.id || maternalGF.motherId === target.id)) ||
      (maternalGM && (maternalGM.fatherId === target.id || maternalGM.motherId === target.id))
    ) {
      const gender = getGender(target);
      return gender === 'male' ? 'Great-Grandfather' : gender === 'female' ? 'Great-Grandmother' : 'Great-Grandparent';
    }
  }

  // 7. Grandchildren
  if (target.fatherId) {
    const targetFather = allMembers.find(m => m.id === target.fatherId);
    if (targetFather && (targetFather.fatherId === loggedIn.id || targetFather.motherId === loggedIn.id)) {
      const gender = getGender(target);
      return gender === 'male' ? 'Grandson' : gender === 'female' ? 'Granddaughter' : 'Grandchild';
    }
  }
  if (target.motherId) {
    const targetMother = allMembers.find(m => m.id === target.motherId);
    if (targetMother && (targetMother.fatherId === loggedIn.id || targetMother.motherId === loggedIn.id)) {
      const gender = getGender(target);
      return gender === 'male' ? 'Grandson' : gender === 'female' ? 'Granddaughter' : 'Grandchild';
    }
  }

  // 8. Uncles / Aunts
  if (loggedInFather && areSiblings(target, loggedInFather)) {
    const gender = getGender(target);
    const side = 'Paternal';
    const relName = gender === 'male' ? 'Uncle' : gender === 'female' ? 'Aunt' : 'Uncle/Aunt';
    return `${relName} (${side})`;
  }
  if (loggedInMother && areSiblings(target, loggedInMother)) {
    const gender = getGender(target);
    const side = 'Maternal';
    const relName = gender === 'male' ? 'Uncle' : gender === 'female' ? 'Aunt' : 'Uncle/Aunt';
    return `${relName} (${side})`;
  }

  // 9. Cousins
  if (target.fatherId) {
    const targetFather = allMembers.find(m => m.id === target.fatherId);
    if (targetFather && (
      (loggedInFather && areSiblings(targetFather, loggedInFather)) ||
      (loggedInMother && areSiblings(targetFather, loggedInMother))
    )) {
      return 'First Cousin';
    }
  }
  if (target.motherId) {
    const targetMother = allMembers.find(m => m.id === target.motherId);
    if (targetMother && (
      (loggedInFather && areSiblings(targetMother, loggedInFather)) ||
      (loggedInMother && areSiblings(targetMother, loggedInMother))
    )) {
      return 'First Cousin';
    }
  }

  // 10. Niece / Nephew
  if (target.fatherId) {
    const targetFather = allMembers.find(m => m.id === target.fatherId);
    if (targetFather && areSiblings(targetFather, loggedIn)) {
      const gender = getGender(target);
      return gender === 'male' ? 'Nephew' : gender === 'female' ? 'Niece' : 'Niece/Nephew';
    }
  }
  if (target.motherId) {
    const targetMother = allMembers.find(m => m.id === target.motherId);
    if (targetMother && areSiblings(targetMother, loggedIn)) {
      const gender = getGender(target);
      return gender === 'male' ? 'Nephew' : gender === 'female' ? 'Niece' : 'Niece/Nephew';
    }
  }

  // Fallback to their database-stored relation
  return target.relation;
}
