(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const panel = $("social-drawer");
  if (!panel) return;

  const state = {
    app: null,
    auth: null,
    db: null,
    user: null,
    profile: null,
    currencyBalance: null,
    friends: [],
    selectedFriend: null,
    unsubs: [],
    messageUnsub: null,
    callUnsub: null,
    signalUnsub: null,
    callId: null,
    incomingCall: null,
    peer: null,
    localStream: null,
    seenSignals: new Set(),
    pendingCandidates: [],
    configured: false
  };

  const config = window.LITTLE_OLIVE_FIREBASE_CONFIG;
  const validConfig = config && ["apiKey", "authDomain", "projectId", "appId"]
    .every((key) => typeof config[key] === "string" && config[key].trim().length > 0);
  const soleAdminEmail = "abisoyeshonola@gmail.com";
  const firebaseRoot = "https://www.gstatic.com/firebasejs/10.14.1/";
  let firebaseInitPromise = null;

  function setStatus(message, kind = "info") {
    const status = $("social-status");
    status.textContent = message;
    status.dataset.kind = kind;
  }

  function setFormView(view) {
    document.querySelectorAll(".social-auth-tab").forEach((button) => {
      button.classList.toggle("active", button.dataset.authView === view);
    });
    $("social-signin-form").classList.toggle("hidden", view !== "signin");
    $("social-signup-form").classList.toggle("hidden", view !== "signup");
  }

  function explainError(error) {
    if (error?.code === "auth/unauthorized-domain") {
      return "Firebase blocked this site address. Use the hosted HTTPS game and add its domain under Firebase Authentication → Settings → Authorized domains.";
    }
    if (error?.code === "auth/operation-not-allowed") {
      return "Email/password sign-in is disabled. Enable it in Firebase Authentication → Sign-in method.";
    }
    if (error?.code === "permission-denied" || error?.code === "firestore/permission-denied") {
      return "Firebase sign-in worked, but Firestore rejected the profile request. Publish the current Firestore rules in the Firebase Console, then retry.";
    }
    if (error?.code === "failed-precondition") {
      return "Firestore needs an index for this request. Open the error details in Firebase Console and create the suggested index.";
    }
    if (error?.code === "auth/network-request-failed") {
      return "Firebase could not be reached. Check your connection and reload the game.";
    }
    return error?.message || "That request couldn't be completed. Please try again.";
  }

  function showSocialTab(tab) {
    document.querySelectorAll(".social-tab").forEach((button) => {
      button.classList.toggle("active", button.dataset.socialTab === tab);
    });
    ["discover", "friends", "messages"].forEach((view) => {
      $(`social-view-${view}`).classList.toggle("hidden", view !== tab);
    });
    if (tab === "friends") refreshFriends();
    if (tab === "messages") renderConversations();
  }

  function setSignedInView(user, profile) {
    state.user = user;
    state.profile = profile;
    state.currencyBalance = null;
    const admin = isSoleAdmin(user);
    $("social-auth").classList.add("hidden");
    $("social-verify").classList.add("hidden");
    $("social-community").classList.remove("hidden");
    $("admin-currency").classList.toggle("hidden", !admin);
    if (admin) $("admin-currency-username").value = profile.username;
    $("social-username").textContent = `@${profile.username}`;
    $("social-avatar").textContent = profile.username.slice(0, 1).toUpperCase();
    $("social-account-email").textContent = "Verified account · email kept private";
    $("social-status").classList.remove("hidden");
    setStatus("You're signed in. Search an exact username to find a neighbor.", "success");
    setCurrencyStatus("Loading your online balance…");
    startListeners();
    setPresence(true);
    refreshFriends().then(() => loadNearbyPlayers(true));
  }

  function setSignedOutView() {
    state.user = null;
    state.profile = null;
    state.currencyBalance = null;
    window.dispatchEvent(new CustomEvent("little-olive:currency-balance", { detail: { balance: null } }));
    state.friends = [];
    state.selectedFriend = null;
    stopListeners();
    $("social-signup-email").readOnly = false;
    $("social-signup-password").required = true;
    $("social-signup-password").classList.remove("hidden");
    $("social-signup-password").closest("label").classList.remove("hidden");
    $("social-community").classList.add("hidden");
    $("social-verify").classList.add("hidden");
    $("social-auth").classList.remove("hidden");
    $("friend-count").textContent = "0";
    $("verify-signout").classList.add("hidden");
    $("profile-signout").classList.add("hidden");
    $("send-verification").classList.remove("hidden");
    $("refresh-verification").textContent = "I VERIFIED — CHECK AGAIN";
    $("social-status").classList.remove("hidden");
    $("phone-inbox-status").textContent = "Sign in to your account to see messages from accepted friends.";
    $("phone-inbox-list").replaceChildren();
    setStatus(state.configured
      ? "Sign in or create an account. Your email stays private."
      : "Set up the Firebase web app settings before using online accounts.");
    document.querySelectorAll(".social-form input, .social-form select, .social-form button[type=submit]")
      .forEach((control) => { control.disabled = !state.configured; });
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const existing = document.querySelector(`script[src="${src}"]`);
      if (existing) {
        if (existing.dataset.loaded === "true") return resolve();
        existing.addEventListener("load", resolve, { once: true });
        existing.addEventListener("error", () => reject(new Error("A Firebase library could not be loaded.")), { once: true });
        return;
      }
      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      script.onload = () => {
        script.dataset.loaded = "true";
        resolve();
      };
      script.onerror = () => reject(new Error("A Firebase library could not be loaded. Check your internet connection."));
      document.head.append(script);
    });
  }

  function connectFirebase() {
    if (state.configured) return Promise.resolve();
    if (firebaseInitPromise) return firebaseInitPromise;
    firebaseInitPromise = (async () => {
      if (!validConfig) throw new Error("Online services are not configured. Check assets/firebase-config.js.");
      if (window.location.protocol === "file:") {
        throw new Error("Online accounts and player discovery need an HTTPS site. This game is open as a local file; deploy Firebase Hosting or run it on an authorized localhost address.");
      }
      await loadScript(`${firebaseRoot}firebase-app-compat.js`);
      await loadScript(`${firebaseRoot}firebase-auth-compat.js`);
      await loadScript(`${firebaseRoot}firebase-firestore-compat.js`);
      if (!window.firebase?.initializeApp) throw new Error("Firebase did not finish loading. Please try again.");
      state.app = window.firebase.apps.length ? window.firebase.app() : window.firebase.initializeApp(config);
      state.auth = state.app.auth();
      state.db = state.app.firestore();
      await state.auth.setPersistence(window.firebase.auth.Auth.Persistence.LOCAL);
      state.configured = true;
      state.auth.onAuthStateChanged(handleAuthChange, (error) => {
        setStatus(`Account status couldn't be checked: ${explainError(error)}`, "error");
      });
    })();
    return firebaseInitPromise.finally(() => { firebaseInitPromise = null; });
  }

  function profileRef(uid) {
    return state.db.collection("profiles").doc(uid);
  }

  function currencyWalletRef(uid) {
    return state.db.collection("currencyWallets").doc(uid);
  }

  function usernameRef(usernameLower) {
    return state.db.collection("usernameLookup").doc(usernameLower);
  }

  function isSoleAdmin(user = state.user) {
    return Boolean(user?.emailVerified && user.email?.toLowerCase() === soleAdminEmail);
  }

  function formatCurrency(value) {
    return value.toLocaleString("en-US");
  }

  function setCurrencyStatus(message, kind = "info") {
    const status = $("currency-status");
    status.textContent = message;
    status.dataset.kind = kind;
  }

  function renderCurrencyBalance(snapshot) {
    const balance = normalizeWalletBalance(snapshot.exists ? snapshot.data().balance : 0);
    if (balance === null) {
      setCurrencyStatus("Your Sparks balance could not be read safely.", "error");
      state.currencyBalance = null;
      window.dispatchEvent(new CustomEvent("little-olive:currency-balance", { detail: { balance: null } }));
      return;
    }
    state.currencyBalance = balance;
    $("currency-balance").textContent = `${formatCurrency(balance)} ✦`;
    if ($("currency-status").dataset.kind !== "success") {
      setCurrencyStatus("Your online balance updates automatically.");
    }
    window.dispatchEvent(new CustomEvent("little-olive:currency-balance", { detail: { balance } }));
  }

  function parseCurrencyAmount(value) {
    if (!/^[0-9]{1,16}$/.test(value)) return null;
    const amount = Number(value);
    return Number.isSafeInteger(amount) && amount > 0 ? amount : null;
  }

  function normalizeWalletBalance(value) {
    if (Number.isSafeInteger(value) && value >= 0) return value;
    if (typeof value === "string" && /^[0-9]{1,16}$/.test(value)) {
      const balance = Number(value);
      if (Number.isSafeInteger(balance) && balance >= 0) return balance;
    }
    return null;
  }

  async function grantCurrency() {
    if (!isSoleAdmin()) throw new Error("Only the owner's verified account can grant Sparks.");

    const username = $("admin-currency-username").value.trim();
    const amountText = $("admin-currency-amount").value.trim();
    const amount = parseCurrencyAmount(amountText);
    if (!/^[A-Za-z0-9_]{3,18}$/.test(username) || amount === null) {
      throw new Error("Enter a valid player username and a whole-number amount.");
    }

    const lookup = await usernameRef(username.toLowerCase()).get();
    if (!lookup.exists || typeof lookup.data().uid !== "string") {
      throw new Error("No player profile was found for that username.");
    }

    const recipient = lookup.data();
    const walletRef = currencyWalletRef(recipient.uid);
    const grantRef = state.db.collection("currencyGrants").doc();
    let balanceAfter = 0;
    await state.db.runTransaction(async (transaction) => {
      const wallet = await transaction.get(walletRef);
      const currentBalance = normalizeWalletBalance(wallet.exists ? wallet.data().balance : 0);
      if (currentBalance === null) {
        throw new Error("That player's Sparks balance is invalid.");
      }

      balanceAfter = currentBalance + amount;
      if (!Number.isSafeInteger(balanceAfter)) throw new Error("That wallet has reached the safe currency limit.");

      transaction.set(walletRef, {
        uid: recipient.uid,
        balance: balanceAfter,
        updatedAt: window.firebase.firestore.FieldValue.serverTimestamp(),
        updatedBy: state.user.uid,
        lastOperationId: grantRef.id,
        lastOperationType: "grant"
      });
      transaction.set(grantRef, {
        adminUid: state.user.uid,
        recipientUid: recipient.uid,
        recipientUsername: recipient.username,
        amount,
        balanceAfter,
        createdAt: window.firebase.firestore.FieldValue.serverTimestamp()
      });
    });

    $("admin-currency-amount").value = "";
    setCurrencyStatus(`Gave ${formatCurrency(amount)} ✦ to @${recipient.username}.`, "success");
  }

  async function spendCurrency(amount, itemId) {
    if (!state.user || !state.profile || !Number.isSafeInteger(amount) || amount <= 0) {
      throw new Error("Sign in and choose a valid shop item before spending Sparks.");
    }
    if (typeof itemId !== "string" || itemId.length < 1 || itemId.length > 80) {
      throw new Error("That shop item could not be identified.");
    }

    const walletRef = currencyWalletRef(state.user.uid);
    const purchaseRef = state.db.collection("currencyPurchases").doc();
    await state.db.runTransaction(async (transaction) => {
      const wallet = await transaction.get(walletRef);
      const balance = normalizeWalletBalance(wallet.exists ? wallet.data().balance : 0);
      if (balance === null || balance < amount) {
        throw new Error("Not enough online Sparks for that purchase.");
      }

      const balanceAfter = balance - amount;
      transaction.update(walletRef, {
        balance: balanceAfter,
        updatedAt: window.firebase.firestore.FieldValue.serverTimestamp(),
        updatedBy: state.user.uid,
        lastOperationId: purchaseRef.id,
        lastOperationType: "purchase"
      });
      transaction.set(purchaseRef, {
        uid: state.user.uid,
        itemId,
        amount,
        balanceAfter,
        createdAt: window.firebase.firestore.FieldValue.serverTimestamp()
      });
    });
  }

  async function transferCurrency() {
    if (!state.user || !state.profile) throw new Error("Sign in to send Sparks.");

    const username = $("currency-transfer-username").value.trim();
    const amount = parseCurrencyAmount($("currency-transfer-amount").value.trim());
    if (!/^[A-Za-z0-9_]{3,18}$/.test(username) || amount === null) {
      throw new Error("Enter a valid friend username and whole-number amount.");
    }

    const lookup = await usernameRef(username.toLowerCase()).get();
    if (!lookup.exists || typeof lookup.data().uid !== "string") {
      throw new Error("No player profile was found for that username.");
    }
    const recipient = lookup.data();
    if (recipient.uid === state.user.uid) throw new Error("Choose another player to receive the Sparks.");
    if (!state.friends.some((friend) => friend.uid === recipient.uid)) {
      throw new Error("You can send Sparks to accepted friends. Add and accept each other first.");
    }

    const senderRef = currencyWalletRef(state.user.uid);
    const recipientRef = currencyWalletRef(recipient.uid);
    const transferRef = state.db.collection("currencyTransfers").doc();
    await state.db.runTransaction(async (transaction) => {
      const [sender, recipientWallet] = await Promise.all([
        transaction.get(senderRef),
        transaction.get(recipientRef)
      ]);
      const balance = normalizeWalletBalance(sender.exists ? sender.data().balance : 0);
      const recipientBalance = normalizeWalletBalance(recipientWallet.exists ? recipientWallet.data().balance : 0);
      if (balance === null || recipientBalance === null || balance < amount) {
        throw new Error("You don't have enough online Sparks to send that amount.");
      }

      const senderBalanceAfter = balance - amount;
      const recipientBalanceAfter = recipientBalance + amount;
      if (!Number.isSafeInteger(recipientBalanceAfter)) {
        throw new Error("The recipient's wallet has reached the safe currency limit.");
      }
      transaction.update(senderRef, {
        balance: senderBalanceAfter,
        updatedAt: window.firebase.firestore.FieldValue.serverTimestamp(),
        updatedBy: state.user.uid,
        lastOperationId: transferRef.id,
        lastOperationType: "transfer"
      });
      transaction.set(recipientRef, {
        uid: recipient.uid,
        balance: recipientBalanceAfter,
        updatedAt: window.firebase.firestore.FieldValue.serverTimestamp(),
        updatedBy: state.user.uid,
        lastOperationId: transferRef.id,
        lastOperationType: "transfer"
      }, { merge: true });
      transaction.set(transferRef, {
        fromUid: state.user.uid,
        toUid: recipient.uid,
        fromUsername: state.profile.username,
        toUsername: recipient.username,
        toUsernameLower: recipient.usernameLower,
        amount,
        fromBalanceAfter: senderBalanceAfter,
        createdAt: window.firebase.firestore.FieldValue.serverTimestamp()
      });
    });

    $("currency-transfer-amount").value = "";
    setCurrencyStatus(`Sent ${formatCurrency(amount)} ✦ to @${recipient.username}.`, "success");
  }

  function pairId(uidA, uidB) {
    return [uidA, uidB].sort().join("__");
  }

  function blockRef(uidA, uidB) {
    return state.db.collection("blocks").doc(`${uidA}__${uidB}`);
  }

  async function handleAuthChange(user) {
    state.user = user;
    if (!user) {
      setSignedOutView();
      return;
    }
    state.profile = null;
    state.currencyBalance = null;
    window.dispatchEvent(new CustomEvent("little-olive:currency-balance", { detail: { balance: null } }));
    if (!user.emailVerified) {
      state.profile = null;
      stopListeners();
      $("social-auth").classList.add("hidden");
      $("social-community").classList.add("hidden");
      $("social-verify").classList.remove("hidden");
      $("send-verification").classList.remove("hidden");
      $("refresh-verification").textContent = "I VERIFIED — CHECK AGAIN";
      $("verify-signout").classList.remove("hidden");
      $("social-status").classList.remove("hidden");
      setStatus("Verify your email address before discovering players or using chat.", "info");
      return;
    }
    try {
      const snapshot = await profileRef(user.uid).get();
      if (!snapshot.exists) {
        $("social-auth").classList.remove("hidden");
        $("social-verify").classList.add("hidden");
        $("social-community").classList.add("hidden");
        setFormView("signup");
        $("social-signup-email").value = user.email || "";
        $("social-signup-email").readOnly = true;
        $("social-signup-password").required = false;
        $("social-signup-password").classList.add("hidden");
        $("social-signup-password").closest("label").classList.add("hidden");
        $("profile-signout").classList.remove("hidden");
        $("verify-signout").classList.add("hidden");
        $("social-status").classList.remove("hidden");
        setStatus("Email verified. Finish your player profile with a unique username and age range.", "success");
        return;
      }
      setSignedInView(user, snapshot.data());
    } catch (error) {
      if (error.code === "permission-denied") {
        $("social-auth").classList.add("hidden");
        $("social-community").classList.add("hidden");
        $("social-verify").classList.remove("hidden");
        $("social-verify").querySelector("strong").textContent = "One setup step is still needed.";
        $("social-verify").querySelector("p").textContent =
          "Your account signed in, but Firestore rules blocked profile access. Publish the rules in Firebase Console, then retry.";
        $("send-verification").classList.add("hidden");
        $("refresh-verification").textContent = "RETRY PROFILE";
        $("verify-signout").classList.remove("hidden");
      } else {
        setStatus(`Your player profile couldn't be loaded: ${explainError(error)}`, "error");
      }
    }
  }

  async function registerCurrentUser() {
    const user = state.auth?.currentUser;
    const username = $("social-signup-username").value.trim();
    const ageBand = $("social-age-band").value;
    if (!user || !user.emailVerified || !username || !ageBand || !$("social-age-confirm").checked) {
      throw new Error("Verify your email, choose a username and age range, and confirm you're 13 or older.");
    }
    if (!/^[a-zA-Z0-9_]{3,18}$/.test(username)) {
      throw new Error("Use 3–18 letters, numbers, or underscores for your username.");
    }

    const usernameLower = username.toLowerCase();
    const profile = {
      uid: user.uid,
      username,
      usernameLower,
      ageBand,
      ageConfirmed: true,
      online: false,
      createdAt: window.firebase.firestore.FieldValue.serverTimestamp(),
      lastSeenAt: window.firebase.firestore.FieldValue.serverTimestamp()
    };
    const batch = state.db.batch();
    batch.set(profileRef(user.uid), profile);
    batch.set(usernameRef(usernameLower), {
      uid: user.uid,
      username,
      usernameLower,
      ageBand,
      online: false
    });
    await batch.commit();
    await handleAuthChange(user);
  }

  function onSubmit(formId, handler) {
    $(formId).addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!state.configured) {
        try {
          await connectFirebase();
        } catch (error) {
          setStatus(explainError(error), "error");
          return;
        }
      }
      const button = event.currentTarget.querySelector("button[type=submit]");
      if (button) button.disabled = true;
      try {
        await handler(event);
      } catch (error) {
        setStatus(explainError(error), "error");
      } finally {
        if (button) button.disabled = false;
      }
    });
  }

  function createResultCard({ username, ageBand, online, uid, action, onAction, subtitle }) {
    const row = document.createElement("div");
    row.className = "social-result";
    row.dataset.uid = uid || "";
    const avatar = document.createElement("span");
    avatar.className = "social-result-avatar";
    avatar.textContent = username.slice(0, 1).toUpperCase();
    const copy = document.createElement("span");
    copy.className = "social-result-copy";
    const name = document.createElement("strong");
    name.textContent = `@${username}`;
    const detail = document.createElement("small");
    detail.textContent = subtitle || `${online ? "Around now" : "In the neighborhood"} · ${ageBand === "16_plus" ? "16+" : "13–15"}`;
    copy.append(name, detail);
    row.append(avatar, copy);
    if (action) {
      const button = document.createElement("button");
      button.className = "social-action";
      button.type = "button";
      button.textContent = action.label;
      button.disabled = Boolean(action.disabled);
      button.addEventListener("click", () => onAction?.(uid));
      row.append(button);
    }
    return row;
  }

  function renderEmpty(container, message) {
    container.replaceChildren();
    const empty = document.createElement("div");
    empty.className = "social-empty";
    empty.textContent = message;
    container.append(empty);
  }

  async function searchPlayers(username) {
    const cleanUsername = username.trim().replace(/^@/, "").toLowerCase();
    if (!/^[a-z0-9_]{3,18}$/.test(cleanUsername)) {
      throw new Error("Enter an exact username: 3–18 letters, numbers, or underscores.");
    }
    const snapshot = await usernameRef(cleanUsername).get();
    const container = $("player-results");
    container.replaceChildren();
    if (!snapshot.exists || snapshot.data().uid === state.user.uid) {
      renderEmpty(container, snapshot.exists ? "That's your username." : "No player has that exact username.");
      return;
    }
    const player = snapshot.data();
    const isFriend = state.friends.some((friend) => friend.uid === player.uid);
    container.append(createResultCard({
      ...player,
      action: { label: isFriend ? "FRIENDS" : "ADD FRIEND", disabled: isFriend },
      onAction: async () => {
        try {
          await sendFriendRequest(player);
          setStatus(`Friend request sent to @${player.username}.`, "success");
          buttonStatus(container, player.uid, "REQUEST SENT");
        } catch (error) {
          setStatus(error.message, "error");
        }
      }
    }));
  }

  let nearbyCursor = null;
  let nearbyCount = 0;
  async function loadNearbyPlayers(reset = false) {
    const container = $("nearby-results");
    const button = $("load-neighbors");
    if (!state.user || !state.profile || !state.db) {
      renderEmpty(container, "Sign in and finish your profile to browse players.");
      return;
    }
    if (reset) {
      nearbyCursor = null;
      nearbyCount = 0;
      container.replaceChildren();
    }
    button.disabled = true;
    button.textContent = "LOADING…";
    try {
      let query = state.db.collection("usernameLookup").orderBy("usernameLower").limit(20);
      if (nearbyCursor) query = query.startAfter(nearbyCursor);
      const snapshot = await query.get();
      nearbyCursor = snapshot.docs[snapshot.docs.length - 1] || nearbyCursor;
      for (const playerDoc of snapshot.docs) {
        const player = playerDoc.data();
        if (player.uid === state.user.uid) continue;
        const isFriend = state.friends.some((friend) => friend.uid === player.uid);
        container.append(createResultCard({
          ...player,
          action: { label: isFriend ? "FRIENDS" : "ADD FRIEND", disabled: isFriend },
          onAction: async () => {
            try {
              await sendFriendRequest(player);
              setStatus(`Friend request sent to @${player.username}.`, "success");
              buttonStatus(container, player.uid, "REQUEST SENT");
            } catch (error) {
              setStatus(explainError(error), "error");
            }
          }
        }));
        nearbyCount += 1;
      }
      if (nearbyCount === 0) {
        renderEmpty(container, "No other players have finished creating profiles yet. Invite a friend to join Little Olive.");
        button.textContent = "SHOW PLAYERS";
      } else {
        button.textContent = snapshot.size < 20 ? "ALL PLAYERS SHOWN" : "LOAD MORE";
      }
      button.disabled = snapshot.size < 20;
    } catch (error) {
      setStatus(`Player directory couldn't be loaded: ${explainError(error)}`, "error");
      button.textContent = "TRY AGAIN";
      button.disabled = false;
    }
  }

  function buttonStatus(container, uid, text) {
    container.querySelectorAll(".social-result").forEach((row) => {
      const button = row.querySelector(".social-action");
      if (button && row.dataset.uid === uid) {
        button.textContent = text;
        button.disabled = true;
      }
    });
  }

  async function sendFriendRequest(player) {
    if (state.friends.some((friend) => friend.uid === player.uid)) {
      throw new Error("You are already friends.");
    }
    const requestId = `${state.user.uid}__${player.uid}`;
    const outgoingRef = state.db.collection("friendRequests").doc(requestId);
    const incomingRef = state.db.collection("friendRequests").doc(`${player.uid}__${state.user.uid}`);
    const friendshipRef = state.db.collection("friendships").doc(pairId(state.user.uid, player.uid));
    const [outgoing, incoming, friendship, blockedByMe, blockedByThem] = await Promise.all([
      outgoingRef.get(),
      incomingRef.get(),
      friendshipRef.get(),
      blockRef(state.user.uid, player.uid).get(),
      blockRef(player.uid, state.user.uid).get()
    ]);
    if (friendship.exists && friendship.data().status === "accepted") {
      throw new Error("You are already friends.");
    }
    if (blockedByMe.exists || blockedByThem.exists) throw new Error("This player isn't available for a request.");
    if (incoming.exists && incoming.data().status === "pending") {
      showSocialTab("friends");
      throw new Error("They've already sent you a request. Accept it in Friends.");
    }
    if (outgoing.exists && outgoing.data().status === "pending") {
      throw new Error("Your friend request is already waiting.");
    }
    const request = {
      fromUid: state.user.uid,
      toUid: player.uid,
      fromUsername: state.profile.username,
      fromAgeBand: state.profile.ageBand,
      status: "pending",
      createdAt: window.firebase.firestore.FieldValue.serverTimestamp()
    };
    if (outgoing.exists) {
      await outgoingRef.set({
        ...request,
        respondedAt: null
      });
    } else {
      await outgoingRef.set(request);
    }
  }

  async function refreshFriends() {
    if (!state.user || !state.db) return;
    try {
      const snapshot = await state.db.collection("friendships")
        .where("memberUids", "array-contains", state.user.uid)
        .where("status", "==", "accepted").get();
      const friends = [];
      for (const friendship of snapshot.docs) {
        if (friendship.data().status !== "accepted") continue;
        const uid = friendship.data().memberUids.find((member) => member !== state.user.uid);
        if (!uid) continue;
        const profile = await profileRef(uid).get();
        if (profile.exists) friends.push({ uid, ...profile.data() });
      }
      state.friends = friends;
      $("friend-count").textContent = String(friends.length);
      renderFriendList();
      renderConversations();
    } catch (error) {
      setStatus(`Friends couldn't be loaded: ${error.message}`, "error");
    }
  }

  function renderFriendList() {
    const list = $("friends-list");
    list.replaceChildren();
    if (!state.friends.length) {
      renderEmpty(list, "Your friend list is just getting started.");
      return;
    }
    state.friends.forEach((friend) => {
      list.append(createResultCard({
        ...friend,
        action: { label: "MESSAGE" },
        onAction: () => selectFriend(friend)
      }));
    });
  }

  function renderRequests(snapshot) {
    const list = $("friend-requests");
    list.replaceChildren();
    if (snapshot.empty) {
      renderEmpty(list, "No new requests right now.");
      return;
    }
    snapshot.docs.forEach((requestDoc) => {
      const request = requestDoc.data();
      if (request.status !== "pending") return;
      const row = createResultCard({
        username: request.fromUsername,
        ageBand: request.fromAgeBand,
        uid: request.fromUid,
        subtitle: "Wants to be friends",
        action: { label: "ACCEPT" },
        onAction: () => respondToFriendRequest(requestDoc, true)
      });
      const decline = document.createElement("button");
      decline.className = "social-action";
      decline.type = "button";
      decline.textContent = "DECLINE";
      decline.addEventListener("click", () => respondToFriendRequest(requestDoc, false));
      row.append(decline);
      list.append(row);
    });
    if (!list.childElementCount) renderEmpty(list, "No new requests right now.");
  }

  async function respondToFriendRequest(requestDoc, accept) {
    const request = requestDoc.data();
    try {
      if (!accept) {
        await requestDoc.ref.update({
          status: "declined",
          respondedAt: window.firebase.firestore.FieldValue.serverTimestamp()
        });
        return;
      }
      const friendshipRef = state.db.collection("friendships")
        .doc(pairId(state.user.uid, request.fromUid));
      const batch = state.db.batch();
      batch.update(requestDoc.ref, {
        status: "accepted",
        respondedAt: window.firebase.firestore.FieldValue.serverTimestamp()
      });
      batch.set(friendshipRef, {
        memberUids: [state.user.uid, request.fromUid].sort(),
        status: "accepted",
        createdAt: window.firebase.firestore.FieldValue.serverTimestamp()
      });
      await batch.commit();
      setStatus(`You and @${request.fromUsername} are friends now.`, "success");
      await refreshFriends();
    } catch (error) {
      setStatus(error.message || "The friend request couldn't be updated.", "error");
    }
  }

  function startListeners() {
    stopListeners();
    if (!state.user || !state.db) return;
    const uid = state.user.uid;
    state.unsubs.push(
      state.db.collection("friendRequests").where("toUid", "==", uid).where("status", "==", "pending")
        .onSnapshot(renderRequests, (error) => setStatus(`Requests couldn't be loaded: ${error.message}`, "error")),
      state.db.collection("friendships").where("memberUids", "array-contains", uid)
        .where("status", "==", "accepted")
        .onSnapshot(refreshFriends, (error) => setStatus(`Friends couldn't be refreshed: ${error.message}`, "error")),
      state.db.collection("calls").where("memberUids", "array-contains", uid)
        .where("calleeUid", "==", uid).where("status", "==", "ringing")
        .onSnapshot(handleIncomingCalls, (error) => setStatus(`Incoming calls couldn't be checked: ${error.message}`, "error")),
      currencyWalletRef(uid).onSnapshot(renderCurrencyBalance, (error) => {
        setCurrencyStatus(explainError(error), "error");
      })
    );
  }

  function stopListeners() {
    state.unsubs.forEach((unsubscribe) => unsubscribe());
    state.unsubs = [];
    if (state.messageUnsub) state.messageUnsub();
    state.messageUnsub = null;
    if (state.callUnsub) state.callUnsub();
    state.callUnsub = null;
    if (state.signalUnsub) state.signalUnsub();
    state.signalUnsub = null;
    if (phoneThreadUnsub) phoneThreadUnsub();
    phoneThreadUnsub = null;
    if (state.peer) state.peer.close();
    state.peer = null;
    if (state.localStream) state.localStream.getTracks().forEach((track) => track.stop());
    state.localStream = null;
  }

  async function setPresence(online) {
    if (!state.user || !state.profile || !state.db) return;
    const batch = state.db.batch();
    batch.update(profileRef(state.user.uid), {
      online,
      lastSeenAt: window.firebase.firestore.FieldValue.serverTimestamp()
    });
    batch.update(usernameRef(state.profile.usernameLower), { online });
    try {
      await batch.commit();
    } catch (error) {
      if (online) setStatus(`Presence couldn't be updated: ${error.message}`, "error");
    }
  }

  function renderConversations() {
    const list = $("conversation-list");
    list.replaceChildren();
    if (!state.friends.length) {
      renderEmpty(list, "Accept a friend request to start a conversation.");
      return;
    }
    state.friends.forEach((friend) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = `conversation-choice${state.selectedFriend?.uid === friend.uid ? " active" : ""}`;
      button.textContent = `@${friend.username}`;
      const presence = document.createElement("small");
      presence.textContent = friend.online ? "Around now" : "Your friend";
      button.append(presence);
      button.addEventListener("click", () => selectFriend(friend));
      list.append(button);
    });
  }

  function selectFriend(friend) {
    state.selectedFriend = friend;
    showSocialTab("messages");
    renderConversations();
    $("conversation-placeholder").classList.add("hidden");
    $("conversation-messages").classList.remove("hidden");
    $("message-compose").classList.remove("hidden");
    $("conversation-actions").classList.remove("hidden");
    const roomId = pairId(state.user.uid, friend.uid);
    if (state.messageUnsub) state.messageUnsub();
    state.messageUnsub = state.db.collection("chatRooms").doc(roomId).collection("messages")
      .orderBy("sentAt", "asc").limitToLast(60)
      .onSnapshot(renderMessages, (error) => setStatus(`Messages couldn't be loaded: ${error.message}`, "error"));
    const callButton = $("start-call");
    const ageAllowed = state.profile.ageBand === "16_plus" && friend.ageBand === "16_plus";
    callButton.disabled = !ageAllowed;
    callButton.title = ageAllowed
      ? "Start a peer-to-peer voice/video call with this friend"
      : "Voice and video require both friends to be 16 or older.";
  }

  function renderMessages(snapshot) {
    const messages = $("conversation-messages");
    messages.replaceChildren();
    if (snapshot.empty) {
      renderEmpty(messages, "Say hello. Keep it kind.");
      return;
    }
    snapshot.docs.forEach((messageDoc) => {
      const message = messageDoc.data();
      const bubble = document.createElement("div");
      bubble.className = `chat-bubble${message.fromUid === state.user.uid ? " mine" : ""}`;
      const text = document.createElement("span");
      text.textContent = message.body;
      const time = document.createElement("small");
      const sentAt = message.sentAt?.toDate?.();
      time.textContent = sentAt ? sentAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "Just now";
      bubble.append(text, time);
      messages.append(bubble);
    });
    messages.scrollTop = messages.scrollHeight;
  }

  async function sendMessage(toUid, body) {
    const cleanBody = body.trim();
    if (!cleanBody || cleanBody.length > 500) throw new Error("Messages must be 1–500 characters.");
    const roomId = pairId(state.user.uid, toUid);
    const roomRef = state.db.collection("chatRooms").doc(roomId);
    await state.db.runTransaction(async (transaction) => {
      const roomSnapshot = await transaction.get(roomRef);
      if (!roomSnapshot.exists) transaction.set(roomRef, {
        memberUids: [state.user.uid, toUid].sort(),
        createdAt: window.firebase.firestore.FieldValue.serverTimestamp()
      });
    });
    await roomRef.collection("messages").add({
      fromUid: state.user.uid,
      body: cleanBody,
      sentAt: window.firebase.firestore.FieldValue.serverTimestamp()
    });
  }

  function showCall(friendName, message) {
    $("call-overlay").classList.remove("hidden");
    $("call-title").textContent = friendName ? `A little call with @${friendName}` : "Incoming friend call";
    $("call-stage").querySelector(".call-waiting").textContent = message;
  }

  function handleIncomingCalls(snapshot) {
    if (snapshot.empty) {
      if (state.incomingCall && !state.callId) {
        state.incomingCall = null;
        $("incoming-call-actions").classList.add("hidden");
        $("call-overlay").classList.add("hidden");
      }
      return;
    }
    if (state.callId || state.peer) return;
    const callDoc = snapshot.docs[0];
    state.incomingCall = { id: callDoc.id, ref: callDoc.ref, ...callDoc.data() };
    showCall(state.incomingCall.callerName, "A friend is calling. Your camera and microphone stay off until you accept.");
    $("incoming-call-actions").classList.remove("hidden");
  }

  async function startCall() {
    if (!state.selectedFriend || state.profile?.ageBand !== "16_plus" || state.selectedFriend.ageBand !== "16_plus") {
      throw new Error("Calls are only available when both friends report an age of 16 or older.");
    }
    const ref = state.db.collection("calls").doc();
    const callerName = state.profile.username;
    const calleeName = state.selectedFriend.username;
    await ref.create({
      callerUid: state.user.uid,
      calleeUid: state.selectedFriend.uid,
      callerName,
      calleeName,
      memberUids: [state.user.uid, state.selectedFriend.uid].sort(),
      status: "ringing",
      createdAt: window.firebase.firestore.FieldValue.serverTimestamp()
    });
    state.callId = ref.id;
    showCall(calleeName, "Waiting for your friend to accept. Camera and microphone are off.");
    watchCall(ref, true, callerName, calleeName);
  }

  async function acceptCall() {
    const call = state.incomingCall;
    if (!call) return;
    await call.ref.update({
      status: "accepted",
      acceptedAt: window.firebase.firestore.FieldValue.serverTimestamp()
    });
    state.callId = call.id;
    state.incomingCall = null;
    $("incoming-call-actions").classList.add("hidden");
    watchCall(call.ref, false, call.callerName, call.calleeName);
  }

  function watchCall(callRef, isCaller, callerName, calleeName) {
    if (state.callUnsub) state.callUnsub();
    state.callUnsub = callRef.onSnapshot(async (snapshot) => {
      if (!snapshot.exists) {
        await endCall(false);
        return;
      }
      const call = snapshot.data();
      if (call.status === "accepted" && !state.peer) {
        try {
          await connectPeerCall(callRef, isCaller, call.callerUid, call.calleeUid, callerName, calleeName);
        } catch (error) {
          setStatus(`Call couldn't connect: ${error.message}`, "error");
          await endCall();
        }
      } else if (["declined", "ended"].includes(call.status)) {
        await endCall(false);
        setStatus(call.status === "declined" ? "Your friend couldn't take the call." : "The call ended.", "info");
      }
    }, (error) => setStatus(`Call status couldn't be checked: ${error.message}`, "error"));
  }

  async function writeSignal(callRef, toUid, type, payload) {
    await callRef.collection("signals").add({
      fromUid: state.user.uid,
      toUid,
      type,
      payload,
      createdAt: window.firebase.firestore.FieldValue.serverTimestamp()
    });
  }

  async function connectPeerCall(callRef, isCaller, callerUid, calleeUid, callerName, calleeName) {
    if (state.peer || !state.callId) return;
    if (!navigator.mediaDevices?.getUserMedia || !window.RTCPeerConnection) {
      throw new Error("This browser doesn't support camera/microphone calls.");
    }
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
    if (!state.callId) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }
    state.localStream = stream;
    $("local-video").srcObject = stream;
    $("local-video").classList.add("active");
    $("remote-video").srcObject = null;
    showCall(isCaller ? calleeName : callerName, "Connecting directly to your friend…");

    const otherUid = isCaller ? calleeUid : callerUid;
    const peer = new RTCPeerConnection({
      iceServers: [{ urls: "stun:stun.l.google.com:19302" }]
    });
    state.peer = peer;
    stream.getTracks().forEach((track) => peer.addTrack(track, stream));
    peer.ontrack = (event) => {
      $("remote-video").srcObject = event.streams[0] || new MediaStream([event.track]);
      $("call-stage").querySelector(".call-waiting").classList.add("hidden");
    };
    peer.onicecandidate = (event) => {
      if (event.candidate && state.callId === callRef.id) {
        writeSignal(callRef, otherUid, "candidate", event.candidate.toJSON())
          .catch((error) => setStatus(`Connection setup couldn't finish: ${error.message}`, "error"));
      }
    };
    peer.onconnectionstatechange = () => {
      if (peer.connectionState === "failed") {
        setStatus("This network couldn't make a direct call. Try another network; this free setup has no relay server.", "error");
      }
      if (peer.connectionState === "connected") {
        $("call-stage").querySelector(".call-waiting").classList.add("hidden");
      }
    };

    state.signalUnsub = callRef.collection("signals")
      .where("toUid", "==", state.user.uid)
      .orderBy("createdAt", "asc")
      .onSnapshot((snapshot) => {
        snapshot.docChanges().forEach((change) => {
          if (change.type !== "added" || state.seenSignals.has(change.doc.id)) return;
          state.seenSignals.add(change.doc.id);
          handleSignal(peer, callRef, otherUid, change.doc.data())
            .catch((error) => setStatus(`Call signaling failed: ${error.message}`, "error"));
        });
      }, (error) => setStatus(`Call signaling couldn't be read: ${error.message}`, "error"));

    if (isCaller) {
      const offer = await peer.createOffer();
      await peer.setLocalDescription(offer);
      await writeSignal(callRef, otherUid, "offer", {
        type: peer.localDescription.type,
        sdp: peer.localDescription.sdp
      });
    }
  }

  async function handleSignal(peer, callRef, otherUid, signal) {
    if (signal.fromUid !== otherUid || signal.toUid !== state.user.uid || !state.callId) return;
    if (signal.type === "offer" && !peer.remoteDescription) {
      await peer.setRemoteDescription(new RTCSessionDescription(signal.payload));
      await flushIceCandidates(peer);
      const answer = await peer.createAnswer();
      await peer.setLocalDescription(answer);
      await writeSignal(callRef, otherUid, "answer", {
        type: peer.localDescription.type,
        sdp: peer.localDescription.sdp
      });
    } else if (signal.type === "answer" && !peer.remoteDescription) {
      await peer.setRemoteDescription(new RTCSessionDescription(signal.payload));
      await flushIceCandidates(peer);
    } else if (signal.type === "candidate") {
      const candidate = new RTCIceCandidate(signal.payload);
      if (peer.remoteDescription) await peer.addIceCandidate(candidate);
      else state.pendingCandidates.push(candidate);
    }
  }

  async function flushIceCandidates(peer) {
    for (const candidate of state.pendingCandidates.splice(0)) {
      await peer.addIceCandidate(candidate);
    }
  }

  async function endCall(notify = true) {
    const callId = state.callId;
    if (state.callUnsub) state.callUnsub();
    if (state.signalUnsub) state.signalUnsub();
    state.callUnsub = null;
    state.signalUnsub = null;
    if (state.peer) {
      state.peer.ontrack = null;
      state.peer.onicecandidate = null;
      state.peer.close();
      state.peer = null;
    }
    if (state.localStream) {
      state.localStream.getTracks().forEach((track) => track.stop());
      state.localStream = null;
    }
    if (notify && callId && state.db) {
      try {
        await state.db.collection("calls").doc(callId).update({
          status: "ended",
          endedAt: window.firebase.firestore.FieldValue.serverTimestamp()
        });
      } catch (error) {
        setStatus(`Call ended locally; its status couldn't be updated: ${error.message}`, "error");
      }
    }
    state.callId = null;
    state.incomingCall = null;
    state.seenSignals.clear();
    state.pendingCandidates = [];
    $("incoming-call-actions").classList.add("hidden");
    $("call-overlay").classList.add("hidden");
    $("local-video").srcObject = null;
    $("local-video").classList.remove("active");
    $("remote-video").srcObject = null;
    $("call-stage").querySelector(".call-waiting").classList.remove("hidden");
  }

  async function blockPlayer() {
    const friend = state.selectedFriend;
    if (!friend || !window.confirm(`Block @${friend.username}? They won't be able to contact you.`)) return;
    if (state.callId) await endCall();
    const batch = state.db.batch();
    batch.set(blockRef(state.user.uid, friend.uid), {
      blockerUid: state.user.uid,
      targetUid: friend.uid,
      createdAt: window.firebase.firestore.FieldValue.serverTimestamp()
    });
    batch.delete(state.db.collection("friendships").doc(pairId(state.user.uid, friend.uid)));
    const requestIds = [
      `${state.user.uid}__${friend.uid}`,
      `${friend.uid}__${state.user.uid}`
    ];
    for (const requestId of requestIds) {
      const requestRef = state.db.collection("friendRequests").doc(requestId);
      const request = await requestRef.get();
      if (request.exists) batch.delete(requestRef);
    }
    await batch.commit();
    state.selectedFriend = null;
    setStatus("Player blocked. The friendship and chat are closed.", "success");
    await refreshFriends();
    $("conversation-placeholder").classList.remove("hidden");
    $("conversation-messages").classList.add("hidden");
    $("message-compose").classList.add("hidden");
    $("conversation-actions").classList.add("hidden");
  }

  async function reportPlayer() {
    const friend = state.selectedFriend;
    if (!friend) return;
    const reason = window.prompt("Briefly describe the issue. Please don't include private details.");
    if (!reason) return;
    const cleanReason = reason.trim();
    if (cleanReason.length < 5 || cleanReason.length > 500) {
      throw new Error("Please enter a report between 5 and 500 characters.");
    }
    await state.db.collection("reports").doc(`${state.user.uid}__${friend.uid}`).set({
      reporterUid: state.user.uid,
      targetUid: friend.uid,
      reason: cleanReason,
      createdAt: window.firebase.firestore.FieldValue.serverTimestamp()
    });
    setStatus("Report sent. Thank you for helping keep the neighborhood kind.", "success");
  }

  let phoneThreadUnsub = null;
  let phoneThreadFriend = null;

  function setPhoneInboxStatus(message) {
    $("phone-inbox-status").textContent = message;
  }

  async function populatePhoneInbox() {
    const list = $("phone-inbox-list");
    const loginButton = $("phone-inbox-account");
    list.replaceChildren();
    loginButton.classList.add("hidden");
    phoneThreadFriend = null;
    if (phoneThreadUnsub) {
      phoneThreadUnsub();
      phoneThreadUnsub = null;
    }

    try {
      await connectFirebase();
      if (!state.user || !state.profile) {
        setPhoneInboxStatus(state.user
          ? "Finish setting up your verified player profile to read friend messages."
          : "Sign in to your account to see messages from accepted friends.");
        loginButton.classList.remove("hidden");
        return;
      }

      const friendships = await state.db.collection("friendships")
        .where("memberUids", "array-contains", state.user.uid)
        .where("status", "==", "accepted").get();
      const friends = [];
      for (const doc of friendships.docs) {
        const friendUid = doc.data().memberUids.find((uid) => uid !== state.user.uid);
        if (!friendUid) continue;
        const profile = await profileRef(friendUid).get();
        if (profile.exists) friends.push({ uid: friendUid, ...profile.data() });
      }
      state.friends = friends;
      $("friend-count").textContent = String(friends.length);
      if (!friends.length) {
        setPhoneInboxStatus("Your inbox is ready. Add an accepted friend to start a conversation.");
        return;
      }

      setPhoneInboxStatus(`${friends.length} friend${friends.length === 1 ? "" : "s"} in your inbox.`);
      for (const friend of friends) {
        const roomId = pairId(state.user.uid, friend.uid);
        const room = await state.db.collection("chatRooms").doc(roomId).get();
        const messages = room.exists
          ? await state.db.collection("chatRooms").doc(roomId).collection("messages")
            .orderBy("sentAt", "desc").limit(1).get()
          : null;
        const latest = messages?.docs[0]?.data();
        const button = document.createElement("button");
        button.type = "button";
        button.className = "phone-inbox-item";
        const avatar = document.createElement("span");
        avatar.className = "phone-inbox-avatar";
        avatar.textContent = friend.username.slice(0, 1).toUpperCase();
        const copy = document.createElement("span");
        copy.className = "phone-inbox-copy";
        const name = document.createElement("strong");
        name.textContent = `@${friend.username}`;
        const preview = document.createElement("small");
        preview.textContent = latest
          ? `${latest.fromUid === state.user.uid ? "You: " : ""}${latest.body}`
          : "Start a friendly conversation";
        copy.append(name, preview);
        button.append(avatar, copy);
        button.addEventListener("click", () => openPhoneThread(friend));
        list.append(button);
      }
    } catch (error) {
      setPhoneInboxStatus(explainError(error));
    }
  }

  async function openPhoneThread(friend) {
    phoneThreadFriend = friend;
    $("phone-thread-title").textContent = `@${friend.username}`;
    $("phone-thread").classList.remove("hidden");
    $("phone-inbox-list").classList.add("hidden");
    const thread = $("phone-thread-messages");
    thread.replaceChildren();
    if (phoneThreadUnsub) phoneThreadUnsub();
    const roomRef = state.db.collection("chatRooms").doc(pairId(state.user.uid, friend.uid));
    try {
      await state.db.runTransaction(async (transaction) => {
        const room = await transaction.get(roomRef);
        if (!room.exists) transaction.set(roomRef, {
          memberUids: [state.user.uid, friend.uid].sort(),
          createdAt: window.firebase.firestore.FieldValue.serverTimestamp()
        });
      });
      phoneThreadUnsub = roomRef.collection("messages")
        .orderBy("sentAt", "asc").limitToLast(24)
        .onSnapshot(renderPhoneThread, (error) => setPhoneInboxStatus(explainError(error)));
    } catch (error) {
      setPhoneInboxStatus(explainError(error));
      $("phone-thread").classList.add("hidden");
      $("phone-inbox-list").classList.remove("hidden");
    }
  }

  function renderPhoneThread(snapshot) {
    const thread = $("phone-thread-messages");
    thread.replaceChildren();
    snapshot.docs.forEach((doc) => {
      const message = doc.data();
      const bubble = document.createElement("div");
      bubble.className = `phone-thread-bubble${message.fromUid === state.user.uid ? " mine" : ""}`;
      bubble.textContent = message.body;
      thread.append(bubble);
    });
    thread.scrollTop = thread.scrollHeight;
  }

  window.addEventListener("little-olive:phone-inbox", () => {
    populatePhoneInbox().catch((error) => setPhoneInboxStatus(explainError(error)));
  });
  $("phone-message-compose").addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!phoneThreadFriend) return;
    const button = event.currentTarget.querySelector("button[type=submit]");
    button.disabled = true;
    try {
      const friend = phoneThreadFriend;
      await sendMessage(friend.uid, $("phone-message-input").value);
      $("phone-message-input").value = "";
      await populatePhoneInbox();
      await openPhoneThread(friend);
    } catch (error) {
      setPhoneInboxStatus(explainError(error));
    } finally {
      button.disabled = false;
    }
  });

  $("open-social").addEventListener("click", async () => {
    panel.classList.remove("hidden");
    if (!validConfig) {
      setSignedOutView();
      return;
    }
    try {
      await connectFirebase();
    } catch (error) {
      setStatus(error.message, "error");
    }
  });
  $("close-social").addEventListener("click", () => panel.classList.add("hidden"));
  $("admin-currency-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = event.currentTarget.querySelector("button[type=submit]");
    button.disabled = true;
    try {
      await grantCurrency();
    } catch (error) {
      const message = error.code === "permission-denied"
        ? isSoleAdmin()
          ? "Firestore rejected this grant. Reload the game and retry; if it persists, the deployed wallet rules do not match."
          : "Sign in with the verified owner account to grant Sparks."
        : explainError(error);
      setCurrencyStatus(message, "error");
    } finally {
      button.disabled = false;
    }
  });
  $("currency-transfer-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = event.currentTarget.querySelector("button[type=submit]");
    button.disabled = true;
    try {
      await transferCurrency();
    } catch (error) {
      const message = error.code === "permission-denied"
        ? "The transfer was blocked by the wallet rules. Check that you are still friends and try again."
        : explainError(error);
      setCurrencyStatus(message, "error");
    } finally {
      button.disabled = false;
    }
  });
  $("load-neighbors").addEventListener("click", () => {
    loadNearbyPlayers($("load-neighbors").textContent === "TRY AGAIN");
  });
  document.querySelectorAll(".social-auth-tab").forEach((button) => {
    button.addEventListener("click", () => setFormView(button.dataset.authView));
  });
  document.querySelectorAll(".social-tab").forEach((button) => {
    button.addEventListener("click", () => showSocialTab(button.dataset.socialTab));
  });

  onSubmit("social-signin-form", async () => {
    await state.auth.signInWithEmailAndPassword(
      $("social-signin-email").value.trim(),
      $("social-signin-password").value
    );
    $("social-signin-password").value = "";
  });
  onSubmit("social-signup-form", async () => {
    if (!$("social-age-confirm").checked) throw new Error("This community is for players aged 13 and older.");
    let user = state.auth.currentUser;
    if (!user) {
      const credential = await state.auth.createUserWithEmailAndPassword(
        $("social-signup-email").value.trim(),
        $("social-signup-password").value
      );
      user = credential.user;
      await user.sendEmailVerification();
      $("social-signup-password").value = "";
      $("social-auth").classList.add("hidden");
      $("social-verify").classList.remove("hidden");
      setStatus("Check your inbox, verify your email, then return here and check again.", "success");
      return;
    }
    await user.reload();
    await user.getIdToken(true);
    if (!user.emailVerified) throw new Error("Verify your email before creating your player profile.");
    await registerCurrentUser();
  });

  $("reset-password").addEventListener("click", async () => {
    if (!state.configured) return setStatus("Configure Firebase before requesting a password reset.", "error");
    const email = $("social-signin-email").value.trim();
    if (!email) return setStatus("Enter your email address first.", "error");
    try {
      await state.auth.sendPasswordResetEmail(email);
      setStatus("If that account exists, a password reset link is on its way.", "success");
    } catch (error) {
      setStatus(`Password reset couldn't be sent: ${error.message}`, "error");
    }
  });
  $("send-verification").addEventListener("click", async () => {
    try {
      await state.auth.currentUser.sendEmailVerification();
      setStatus("Verification email sent. Check your inbox.", "success");
    } catch (error) {
      setStatus(`Verification email couldn't be sent: ${error.message}`, "error");
    }
  });
  $("refresh-verification").addEventListener("click", async () => {
    try {
      await state.auth.currentUser.reload();
      await state.auth.currentUser.getIdToken(true);
      await handleAuthChange(state.auth.currentUser);
    } catch (error) {
      setStatus(`Account verification couldn't be checked: ${error.message}`, "error");
    }
  });
  $("social-signout").addEventListener("click", async () => {
    try {
      await setPresence(false);
      await state.auth.signOut();
      setStatus("You've signed out. Your game save stays on this device.", "success");
    } catch (error) {
      setStatus(`Sign out couldn't finish: ${error.message}`, "error");
    }
  });
  async function signOutAccount() {
    try {
      await state.auth.signOut();
      setStatus("You've signed out. Your game save stays on this device.", "success");
    } catch (error) {
      setStatus(`Sign out couldn't finish: ${explainError(error)}`, "error");
    }
  }
  $("verify-signout").addEventListener("click", signOutAccount);
  $("profile-signout").addEventListener("click", signOutAccount);
  onSubmit("player-search-form", async () => {
    const button = $("player-search-form").querySelector("button");
    button.disabled = true;
    try {
      await searchPlayers($("player-search-input").value);
    } finally {
      button.disabled = false;
    }
  });
  onSubmit("message-compose", async () => {
    if (!state.selectedFriend) throw new Error("Choose a friend first.");
    await sendMessage(state.selectedFriend.uid, $("message-input").value);
    $("message-input").value = "";
  });

  $("start-call").addEventListener("click", async () => {
    const button = $("start-call");
    button.disabled = true;
    try {
      await startCall();
    } catch (error) {
      setStatus(`Call couldn't start: ${error.message}`, "error");
      if (state.callId) await endCall();
    } finally {
      button.disabled = false;
    }
  });
  $("accept-call").addEventListener("click", async () => {
    try {
      await acceptCall();
    } catch (error) {
      setStatus(`Call couldn't be accepted: ${error.message}`, "error");
      await endCall(false);
    }
  });
  $("decline-call").addEventListener("click", async () => {
    if (!state.incomingCall) return;
    try {
      await state.incomingCall.ref.update({
        status: "declined",
        endedAt: window.firebase.firestore.FieldValue.serverTimestamp()
      });
    } catch (error) {
      setStatus(`Call couldn't be declined: ${error.message}`, "error");
    }
    await endCall(false);
  });
  $("end-call").addEventListener("click", () => endCall());
  $("block-player").addEventListener("click", () => {
    blockPlayer().catch((error) => setStatus(`Player couldn't be blocked: ${error.message}`, "error"));
  });
  $("report-player").addEventListener("click", () => {
    reportPlayer().catch((error) => setStatus(`Report couldn't be sent: ${error.message}`, "error"));
  });
  window.addEventListener("beforeunload", () => {
    if (state.user && state.profile) setPresence(false);
    if (state.peer) state.peer.close();
    if (state.localStream) state.localStream.getTracks().forEach((track) => track.stop());
  });

  window.LittleOliveCurrency = Object.freeze({
    isSignedIn: () => Boolean(state.user && state.profile),
    getBalance: () => Number.isSafeInteger(state.currencyBalance) ? state.currencyBalance : 0,
    spend: spendCurrency
  });

  if (!validConfig) setSignedOutView();
  else {
    $("social-status").textContent = "Firebase settings found. Sign in to meet other players.";
    document.querySelectorAll(".social-form input, .social-form select, .social-form button[type=submit]")
      .forEach((control) => { control.disabled = false; });
  }
})();
