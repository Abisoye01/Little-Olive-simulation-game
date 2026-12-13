"use strict";

const admin = require("firebase-admin");
const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { defineSecret } = require("firebase-functions/params");
const { setGlobalOptions } = require("firebase-functions/v2");
const { AccessToken, RoomServiceClient } = require("livekit-server-sdk");

admin.initializeApp();
setGlobalOptions({ region: "europe-west1", maxInstances: 10 });

const db = admin.firestore();
const liveKitUrl = defineSecret("LIVEKIT_URL");
const liveKitKey = defineSecret("LIVEKIT_API_KEY");
const liveKitSecret = defineSecret("LIVEKIT_API_SECRET");
const callSecrets = [liveKitUrl, liveKitKey, liveKitSecret];
const AGE_BANDS = new Set(["13_15", "16_plus"]);
const USERNAME_PATTERN = /^[a-zA-Z0-9_]{3,18}$/;

function requireUser(request, requireVerified = true) {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to use this feature.");
  if (requireVerified && request.auth.token.email_verified !== true) {
    throw new HttpsError("permission-denied", "Verify your email address first.");
  }
  return request.auth.uid;
}

function requireUid(value, field = "Player") {
  if (typeof value !== "string" || value.length < 1 || value.length > 128) {
    throw new HttpsError("invalid-argument", `${field} is not valid.`);
  }
  return value;
}

function friendshipId(uidA, uidB) {
  return [uidA, uidB].sort().join("__");
}

function blockRef(uidA, uidB) {
  return db.collection("blocks").doc(`${uidA}__${uidB}`);
}

function getProfile(uid, transaction) {
  const ref = db.collection("profiles").doc(uid);
  return transaction ? transaction.get(ref) : ref.get();
}

async function requireProfile(uid) {
  const snapshot = await getProfile(uid);
  if (!snapshot.exists) throw new HttpsError("failed-precondition", "Finish creating your player profile first.");
  return snapshot.data();
}

async function consumeRate(uid, action, limit, windowMs) {
  const ref = db.collection("rateLimits").doc(`${uid}__${action}`);
  const now = Date.now();
  await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(ref);
    const recent = (snapshot.data()?.hits || []).filter((time) => Number.isFinite(time) && time > now - windowMs);
    if (recent.length >= limit) {
      throw new HttpsError("resource-exhausted", "Please wait a little before trying that again.");
    }
    recent.push(now);
    transaction.set(ref, { hits: recent, updatedAt: admin.firestore.FieldValue.serverTimestamp() });
  });
}

async function assertCanInteract(uidA, uidB, transaction) {
  const relationRef = db.collection("friendships").doc(friendshipId(uidA, uidB));
  const forwardBlock = blockRef(uidA, uidB);
  const reverseBlock = blockRef(uidB, uidA);
  const [relation, forward, reverse] = transaction
    ? await Promise.all([transaction.get(relationRef), transaction.get(forwardBlock), transaction.get(reverseBlock)])
    : await Promise.all([relationRef.get(), forwardBlock.get(), reverseBlock.get()]);
  if (!relation.exists || relation.data().status !== "accepted") {
    throw new HttpsError("permission-denied", "You can only contact accepted friends.");
  }
  if (forward.exists || reverse.exists) {
    throw new HttpsError("permission-denied", "This player is no longer available for contact.");
  }
}

async function makeCallToken(uid, roomName) {
  const token = new AccessToken(liveKitKey.value(), liveKitSecret.value(), { identity: uid, ttl: "10m" });
  token.addGrant({ roomJoin: true, room: roomName, canPublish: true, canSubscribe: true });
  return token.toJwt();
}

function roomService() {
  return new RoomServiceClient(liveKitUrl.value(), liveKitKey.value(), liveKitSecret.value());
}

async function closeLiveKitRoom(roomName) {
  if (!roomName) return;
  try {
    await roomService().deleteRoom(roomName);
  } catch (error) {
    if ([404, 5, "NotFound", "NOT_FOUND"].includes(error.code)) return;
    console.error("Could not close LiveKit room", error);
    throw new HttpsError("internal", "The call ended, but its room could not be closed.");
  }
}

exports.registerProfile = onCall(async (request) => {
  const uid = requireUser(request, false);
  const { username, ageBand, ageConfirmed } = request.data || {};
  if (typeof username !== "string" || !USERNAME_PATTERN.test(username)) {
    throw new HttpsError("invalid-argument", "Use 3–18 letters, numbers, or underscores for your username.");
  }
  if (!AGE_BANDS.has(ageBand) || ageConfirmed !== true) {
    throw new HttpsError("invalid-argument", "Confirm that you are 13 or older and choose your age range.");
  }
  await consumeRate(uid, "register", 4, 60 * 60 * 1000);
  const usernameLower = username.toLowerCase();
  const profileRef = db.collection("profiles").doc(uid);
  const usernameRef = db.collection("usernameLookup").doc(usernameLower);
  await db.runTransaction(async (transaction) => {
    const [profile, reserved] = await Promise.all([transaction.get(profileRef), transaction.get(usernameRef)]);
    if (profile.exists) throw new HttpsError("already-exists", "This account already has a player profile.");
    if (reserved.exists) throw new HttpsError("already-exists", "That username is already taken.");
    const publicProfile = {
      uid,
      username,
      usernameLower,
      ageBand,
      online: false,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      lastSeenAt: admin.firestore.FieldValue.serverTimestamp()
    };
    transaction.create(profileRef, publicProfile);
    transaction.create(usernameRef, { uid, username, usernameLower, ageBand, online: false });
  });
  return { ok: true };
});

exports.searchPlayers = onCall(async (request) => {
  const uid = requireUser(request);
  const prefix = request.data?.prefix;
  if (typeof prefix !== "string" || !/^[a-z0-9_]{3,18}$/.test(prefix)) {
    throw new HttpsError("invalid-argument", "Enter at least 3 letters, numbers, or underscores.");
  }
  await consumeRate(uid, "search", 20, 60 * 1000);
  const matches = await db.collection("usernameLookup")
    .orderBy("usernameLower")
    .startAt(prefix)
    .endAt(`${prefix}\uf8ff`)
    .limit(25)
    .get();
  const players = [];
  for (const match of matches.docs) {
    const player = match.data();
    if (player.uid === uid) continue;
    const [blockedForward, blockedReverse] = await Promise.all([
      blockRef(uid, player.uid).get(),
      blockRef(player.uid, uid).get()
    ]);
    if (blockedForward.exists || blockedReverse.exists) continue;
    players.push({
      uid: player.uid,
      username: player.username,
      ageBand: player.ageBand,
      online: player.online === true
    });
  }
  return { players };
});

exports.setPresence = onCall(async (request) => {
  const uid = requireUser(request);
  const online = request.data?.online;
  if (typeof online !== "boolean") throw new HttpsError("invalid-argument", "Presence state is not valid.");
  const snapshot = await getProfile(uid);
  if (!snapshot.exists) throw new HttpsError("failed-precondition", "Create your player profile first.");
  const profile = snapshot.data();
  const changes = {
    online,
    lastSeenAt: admin.firestore.FieldValue.serverTimestamp()
  };
  await Promise.all([
    db.collection("profiles").doc(uid).update(changes),
    db.collection("usernameLookup").doc(profile.usernameLower).update({ online })
  ]);
  return { ok: true };
});

exports.sendFriendRequest = onCall(async (request) => {
  const uid = requireUser(request);
  const toUid = requireUid(request.data?.toUid);
  if (uid === toUid) throw new HttpsError("invalid-argument", "You can't send yourself a friend request.");
  await consumeRate(uid, "friendRequest", 10, 60 * 60 * 1000);
  await Promise.all([requireProfile(uid), requireProfile(toUid)]);
  const requests = db.collection("friendRequests");
  const requestRef = requests.doc(`${uid}__${toUid}`);
  const incomingRef = requests.doc(`${toUid}__${uid}`);
  const relationRef = db.collection("friendships").doc(friendshipId(uid, toUid));
  await db.runTransaction(async (transaction) => {
    const [relation, outgoing, incoming, forward, reverse] = await Promise.all([
      transaction.get(relationRef),
      transaction.get(requestRef),
      transaction.get(incomingRef),
      transaction.get(blockRef(uid, toUid)),
      transaction.get(blockRef(toUid, uid))
    ]);
    if (relation.exists && relation.data().status === "accepted") {
      throw new HttpsError("already-exists", "You are already friends.");
    }
    if (outgoing.exists && outgoing.data().status === "pending") {
      throw new HttpsError("already-exists", "Your friend request is already waiting.");
    }
    if (forward.exists || reverse.exists) {
      throw new HttpsError("permission-denied", "This player is not available for a request.");
    }
    if (incoming.exists && incoming.data().status === "pending") {
      throw new HttpsError("failed-precondition", "This player has already sent you a request. Accept it in Friends.");
    }
    transaction.set(requestRef, {
      fromUid: uid,
      toUid,
      status: "pending",
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });
  });
  return { ok: true };
});

exports.respondToFriendRequest = onCall(async (request) => {
  const uid = requireUser(request);
  const requestId = requireUid(request.data?.requestId, "Request");
  const accept = request.data?.accept;
  if (typeof accept !== "boolean") throw new HttpsError("invalid-argument", "Choose whether to accept the request.");
  const requestRef = db.collection("friendRequests").doc(requestId);
  await db.runTransaction(async (transaction) => {
    const requestSnapshot = await transaction.get(requestRef);
    if (!requestSnapshot.exists) throw new HttpsError("not-found", "That friend request is no longer available.");
    const friendRequest = requestSnapshot.data();
    if (friendRequest.toUid !== uid || friendRequest.status !== "pending") {
      throw new HttpsError("permission-denied", "You can't respond to this friend request.");
    }
    const relationRef = db.collection("friendships").doc(friendshipId(uid, friendRequest.fromUid));
    const forwardBlock = blockRef(uid, friendRequest.fromUid);
    const reverseBlock = blockRef(friendRequest.fromUid, uid);
    const [relation, forward, reverse] = await Promise.all([
      transaction.get(relationRef), transaction.get(forwardBlock), transaction.get(reverseBlock)
    ]);
    if (forward.exists || reverse.exists) {
      transaction.update(requestRef, { status: "declined", respondedAt: admin.firestore.FieldValue.serverTimestamp() });
      return;
    }
    transaction.update(requestRef, {
      status: accept ? "accepted" : "declined",
      respondedAt: admin.firestore.FieldValue.serverTimestamp()
    });
    if (accept && !relation.exists) {
      transaction.create(relationRef, {
        memberUids: [uid, friendRequest.fromUid].sort(),
        status: "accepted",
        createdAt: admin.firestore.FieldValue.serverTimestamp()
      });
    }
  });
  return { ok: true };
});

exports.sendMessage = onCall(async (request) => {
  const uid = requireUser(request);
  const toUid = requireUid(request.data?.toUid);
  const body = typeof request.data?.body === "string" ? request.data.body.trim() : "";
  if (body.length < 1 || body.length > 500) throw new HttpsError("invalid-argument", "Messages must be 1–500 characters.");
  if (uid === toUid) throw new HttpsError("invalid-argument", "You can't message yourself.");
  await consumeRate(uid, "message", 30, 60 * 1000);
  const roomId = friendshipId(uid, toUid);
  const relationRef = db.collection("friendships").doc(roomId);
  const senderBlock = blockRef(uid, toUid);
  const recipientBlock = blockRef(toUid, uid);
  const roomRef = db.collection("chatRooms").doc(roomId);
  const messageRef = roomRef.collection("messages").doc();
  await db.runTransaction(async (transaction) => {
    const [relation, senderBlocked, recipientBlocked, room] = await Promise.all([
      transaction.get(relationRef),
      transaction.get(senderBlock),
      transaction.get(recipientBlock),
      transaction.get(roomRef)
    ]);
    if (!relation.exists || relation.data().status !== "accepted") {
      throw new HttpsError("permission-denied", "You can only message accepted friends.");
    }
    if (senderBlocked.exists || recipientBlocked.exists) {
      throw new HttpsError("permission-denied", "This player is no longer available for contact.");
    }
    if (room.exists && room.data().memberUids.join("__") !== roomId) {
      throw new HttpsError("failed-precondition", "This conversation is not valid.");
    }
    transaction.set(roomRef, {
      memberUids: room.exists ? room.data().memberUids : roomId.split("__"),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    }, { merge: true });
    transaction.create(messageRef, {
      fromUid: uid,
      body,
      sentAt: admin.firestore.FieldValue.serverTimestamp()
    });
  });
  return { ok: true };
});

exports.blockPlayer = onCall(async (request) => {
  const uid = requireUser(request);
  const targetUid = requireUid(request.data?.targetUid);
  if (uid === targetUid) throw new HttpsError("invalid-argument", "You can't block yourself.");
  await requireProfile(targetUid);
  await consumeRate(uid, "block", 10, 60 * 60 * 1000);
  const block = blockRef(uid, targetUid);
  await block.set({ blockerUid: uid, targetUid, createdAt: admin.firestore.FieldValue.serverTimestamp() });
  const relationRef = db.collection("friendships").doc(friendshipId(uid, targetUid));
  await relationRef.delete();
  const pendingRequests = await Promise.all([
    db.collection("friendRequests").where("fromUid", "==", uid).where("toUid", "==", targetUid).where("status", "==", "pending").get(),
    db.collection("friendRequests").where("fromUid", "==", targetUid).where("toUid", "==", uid).where("status", "==", "pending").get()
  ]);
  const batch = db.batch();
  pendingRequests.flatMap((snapshot) => snapshot.docs).forEach((doc) => batch.delete(doc.ref));
  if (pendingRequests.some((snapshot) => !snapshot.empty)) await batch.commit();
  const calls = await db.collection("calls").where("memberUids", "array-contains", uid).get();
  const activeCalls = calls.docs.filter((doc) => {
    const call = doc.data();
    return call.memberUids.includes(targetUid) && ["ringing", "accepted"].includes(call.status);
  });
  for (const callDoc of activeCalls) {
    const call = callDoc.data();
    await callDoc.ref.update({ status: "ended", endedAt: admin.firestore.FieldValue.serverTimestamp() });
    await closeLiveKitRoom(call.roomName);
  }
  return { ok: true };
});

exports.reportPlayer = onCall(async (request) => {
  const uid = requireUser(request);
  const targetUid = requireUid(request.data?.targetUid);
  const reason = typeof request.data?.reason === "string" ? request.data.reason.trim() : "";
  if (uid === targetUid) throw new HttpsError("invalid-argument", "Choose another player to report.");
  if (reason.length < 5 || reason.length > 500) {
    throw new HttpsError("invalid-argument", "Please enter a short report between 5 and 500 characters.");
  }
  await consumeRate(uid, "report", 3, 24 * 60 * 60 * 1000);
  await requireProfile(targetUid);
  await db.collection("reports").add({
    reporterUid: uid,
    targetUid,
    reason,
    status: "new",
    createdAt: admin.firestore.FieldValue.serverTimestamp()
  });
  return { ok: true };
});

async function getEligibleCallProfiles(callerUid, calleeUid) {
  const [caller, callee] = await Promise.all([requireProfile(callerUid), requireProfile(calleeUid)]);
  if (caller.ageBand !== "16_plus" || callee.ageBand !== "16_plus") {
    throw new HttpsError("permission-denied", "Calls are only available when both friends report an age of 16 or older.");
  }
  await assertCanInteract(callerUid, calleeUid);
  return { caller, callee };
}

exports.startCall = onCall({ secrets: callSecrets }, async (request) => {
  const uid = requireUser(request);
  const toUid = requireUid(request.data?.toUid);
  if (uid === toUid) throw new HttpsError("invalid-argument", "You can't call yourself.");
  await consumeRate(uid, "call", 5, 60 * 60 * 1000);
  const { caller, callee } = await getEligibleCallProfiles(uid, toUid);
  const callRef = db.collection("calls").doc();
  const roomName = `little-olive-${callRef.id}`;
  await db.runTransaction(async (transaction) => {
    await assertCanInteract(uid, toUid, transaction);
    transaction.create(callRef, {
      callerUid: uid,
      calleeUid: toUid,
      callerName: caller.username,
      calleeName: callee.username,
      memberUids: [uid, toUid].sort(),
      roomName,
      status: "ringing",
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      expiresAt: admin.firestore.Timestamp.fromMillis(Date.now() + 60 * 1000)
    });
  });
  return { callId: callRef.id, friendName: callee.username };
});

exports.joinCall = onCall({ secrets: callSecrets }, async (request) => {
  const uid = requireUser(request);
  const callId = requireUid(request.data?.callId, "Call");
  const callRef = db.collection("calls").doc(callId);
  const callSnapshot = await callRef.get();
  if (!callSnapshot.exists) throw new HttpsError("not-found", "That call is no longer available.");
  const call = callSnapshot.data();
  if (!call.memberUids.includes(uid) || call.status !== "accepted") {
    throw new HttpsError("permission-denied", "Join only after your friend accepts the call.");
  }
  await getEligibleCallProfiles(call.callerUid, call.calleeUid);
  const token = await makeCallToken(uid, call.roomName);
  return {
    callId: callRef.id,
    url: liveKitUrl.value(),
    token,
    friendName: uid === call.callerUid ? call.calleeName : call.callerName
  };
});

exports.respondToCall = onCall({ secrets: callSecrets }, async (request) => {
  const uid = requireUser(request);
  const callId = requireUid(request.data?.callId, "Call");
  const accept = request.data?.accept;
  if (typeof accept !== "boolean") throw new HttpsError("invalid-argument", "Choose whether to accept the call.");
  const callRef = db.collection("calls").doc(callId);
  const callSnapshot = await callRef.get();
  if (!callSnapshot.exists) throw new HttpsError("not-found", "That call is no longer available.");
  const call = callSnapshot.data();
  if (call.calleeUid !== uid || call.status !== "ringing") {
    throw new HttpsError("permission-denied", "You can't respond to this call.");
  }
  if (call.expiresAt.toMillis() < Date.now()) {
    await callRef.update({ status: "missed" });
    throw new HttpsError("deadline-exceeded", "This call has expired.");
  }
  if (!accept) {
    await db.runTransaction(async (transaction) => {
      const current = await transaction.get(callRef);
      if (!current.exists || current.data().calleeUid !== uid || current.data().status !== "ringing") {
        throw new HttpsError("failed-precondition", "This call is no longer ringing.");
      }
      transaction.update(callRef, { status: "declined", endedAt: admin.firestore.FieldValue.serverTimestamp() });
    });
    return { ok: true };
  }
  await getEligibleCallProfiles(uid, call.callerUid);
  const token = await makeCallToken(uid, call.roomName);
  await db.runTransaction(async (transaction) => {
    const currentSnapshot = await transaction.get(callRef);
    if (!currentSnapshot.exists) throw new HttpsError("not-found", "That call is no longer available.");
    const current = currentSnapshot.data();
    if (current.calleeUid !== uid || current.status !== "ringing") {
      throw new HttpsError("failed-precondition", "This call is no longer ringing.");
    }
    if (current.expiresAt.toMillis() < Date.now()) {
      throw new HttpsError("deadline-exceeded", "This call has expired.");
    }
    await assertCanInteract(uid, current.callerUid, transaction);
    transaction.update(callRef, { status: "accepted", acceptedAt: admin.firestore.FieldValue.serverTimestamp() });
  });
  return { callId: callRef.id, url: liveKitUrl.value(), token, friendName: call.callerName };
});

exports.endCall = onCall({ secrets: callSecrets }, async (request) => {
  const uid = requireUser(request);
  const callId = requireUid(request.data?.callId, "Call");
  const callRef = db.collection("calls").doc(callId);
  const callSnapshot = await callRef.get();
  if (!callSnapshot.exists) return { ok: true };
  const call = callSnapshot.data();
  if (!call.memberUids.includes(uid)) throw new HttpsError("permission-denied", "You aren't part of this call.");
  if (["ended", "declined", "missed"].includes(call.status)) return { ok: true };
  await callRef.update({ status: "ended", endedAt: admin.firestore.FieldValue.serverTimestamp() });
  await closeLiveKitRoom(call.roomName);
  return { ok: true };
});
