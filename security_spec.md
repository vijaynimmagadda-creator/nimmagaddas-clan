# Security Specification - Family Hub

This document defines the security boundaries, data invariants, and verification payload rules for the Family Hub application's Firestore database instance.

## 1. Data Invariants
1. All core family states (members, ancestors, gallery, messages, events, feed, settings_name) must reside within the top-level `/family_hub/{docId}` document space.
2. The schema structure of each document is strictly fixed:
   - `members` document must only have a `list` property of type List.
   - `ancestors` document must only have a `list` property of type List.
   - `gallery` document must only have a `list` property of type List.
   - `events` document must only have a `list` property of type List.
   - `feed` document must only have a `list` property of type List.
   - `messages` document must only have a `threads` property of type Map.
   - `settings_name` document must only have a `familyName` property of type String, capped at 100 characters.
3. No other documents or collections may be created.
4. Hard deletion of any family state document is forbidden.

## 2. The "Dirty Dozen" Payloads (Anti-Spoofing and Integrity Audit)
These payloads represent attempts to breach type safety, inject ghost fields, or disrupt the family hub:

1. **Member list spoofing (ghost field injection)**
   `{ "list": [], "isAdmin": true }` -> Rejected (keys must strictly be size 1, only "list")
2. **Settings Name type poisoning (Boolean)**
   `{ "familyName": true }` -> Rejected ("familyName" must be a string)
3. **Settings Name size exhaustion (1MB String)**
   `{ "familyName": "<1000000 characters>" }` -> Rejected (string size limit 100 characters)
4. **Incorrect doc name injection**
   `{ "list": [] }` on `/family_hub/random_doc_id` -> Rejected (invalid docName)
5. **Collection injection (unauthorized collections)**
   `{ "name": "Hack" }` on `/arbitrary_collection/abc` -> Rejected (default safety net)
6. **Malicious Chat Thread type poisoning**
   `{ "threads": [] }` on `/family_hub/messages` -> Rejected ("threads" must be a Map, not a List)
7. **Malicious document key injection in events**
   `{ "list": [], "extraKey": 123 }` -> Rejected (keys must strictly be size 1)
8. **Malicious document deletion**
   Attempting DELETE on `/family_hub/members` -> Rejected (deletion forbidden)
9. **Null payload injection**
   `{}` on `/family_hub/members` -> Rejected (must contain required key "list")
10. **Array-to-Map mismatch on gallery**
    `{ "list": {} }` on `/family_hub/gallery` -> Rejected ("list" must be a List)
11. **Injecting extra root fields on settings_name**
    `{ "familyName": "Jones", "custom_prop": "xyz" }` -> Rejected (familyName size mismatch/excess keys)
12. **Root list operation on family_hub**
    Attempting a generic list/query on `/family_hub` without a valid document ID -> Rejected

## 3. Test Cases (Verification Logic)
All operations representing the Dirty Dozen must result in `PERMISSION_DENIED` on the security rules.
This guarantees high-integrity data structures and complete database security.
