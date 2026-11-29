# Hiscord Security Specification

## 1. Data Invariants
1. **Identity Integrity**: A user can only create or modify their own `/users/{userId}` profile, `/users/{userId}/private/info`, `/users/{userId}/joinedServers/{serverId}`, and `/servers/{serverId}/voiceStates/{userId}`.
2. **PII Isolation**: User email addresses and private preferences reside strictly in `/users/{userId}/private/info` and are readable/writable only by the owning user.
3. **Friend Request State Locking**: Friend requests can only be created by `fromUid == request.auth.uid` with `status == 'pending'`. Only `toUid` can transition `pending -> accepted|declined`, and terminal states (`accepted`, `declined`) cannot be mutated back.
4. **DM Thread Isolation**: Only the two `participants` listed on a `/dmThreads/{threadId}` document can read, list, or send messages inside `/dmThreads/{threadId}/messages/{messageId}`.
5. **Server Membership Master Gate**: Access to server channels, messages, and voice states is strictly gated by `/servers/{serverId}/members/{request.auth.uid}` existence (`exists()`).
6. **Message Immutability & Reaction Guard**: Only the message `authorId` may edit `content` or delete the message. Other authenticated members may only toggle `reactions` via a dedicated `affectedKeys().hasOnly(['reactions', 'updatedAt'])` action branch.
7. **Timestamp Integrity**: `createdAt`, `updatedAt`, `joinedAt`, and `lastSeen` must equal `request.time` (server timestamps).

## 2. Dirty Dozen Payloads (Must All Return PERMISSION_DENIED)
1. **Spoofed User Profile Create**: Writing `/users/victim_uid` with `uid: "victim_uid"` while signed in as `attacker_uid`.
2. **Shadow Field on Profile**: Writing `/users/attacker_uid` with an extra undeclared field `isStaff: true`.
3. **Oversized Bio Poisoning**: Updating `/users/attacker_uid` with `bio` > 190 chars.
4. **PII Snooping**: Reading `/users/victim_uid/private/info` while signed in as `attacker_uid`.
5. **Blanket Unauthenticated Read**: Querying `/users` or `/servers` without `request.auth`.
6. **Friend Request Spoofing**: Creating `/friendRequests/fake_req` with `fromUid: "victim_uid"` while signed in as `attacker_uid`.
7. **Self-Accepting Outgoing Friend Request**: Updating `/friendRequests/{id}` to `status: "accepted"` while signed in as `fromUid`.
8. **Mutating Terminal Friend Request**: Updating a `status: "declined"` friend request back to `"accepted"`.
9. **DM Eavesdropping**: Reading `/dmThreads/{threadId}/messages/{msgId}` when `request.auth.uid` is not in `participants`.
10. **Message Content Tampering**: Updating `content` on another user's message in `/servers/{serverId}/channels/{channelId}/messages/{msgId}`.
11. **Non-Member Server Channel Write**: Creating a message in `/servers/{privateServerId}/channels/general/messages/{msgId}` without a `/members/{uid}` document.
12. **Fake Timestamp Injection**: Creating a message with client-backdated `createdAt` instead of `request.time`.
