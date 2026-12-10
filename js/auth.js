/*
  Owner authentication helpers (Supabase Auth)
  - Owners must log in to open owner.html and agreement.html
  - Tenants use tenant.html without owner login
*/

function getSupabaseClient() {
  if (window.RentEaseDB && typeof window.RentEaseDB.isRemote === "function") {
    // reuse shared client from db.js when available
  }
  if (window.__renteaseSupabase) return window.__renteaseSupabase;

  var cfg = window.RENTEASE_CONFIG || {};
  var url = (cfg.supabaseUrl || "").trim();
  var key = (cfg.supabaseAnonKey || "").trim();
  if (!url || !key || !window.supabase) return null;

  window.__renteaseSupabase = window.supabase.createClient(url, key, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storage: window.localStorage
    }
  });
  return window.__renteaseSupabase;
}

async function getOwnerSession() {
  var client = getSupabaseClient();
  if (!client) return null;
  var result = await client.auth.getSession();
  if (result.error) {
    console.error(result.error);
    return null;
  }
  return result.data.session || null;
}

async function ownerLogin(email, password) {
  var client = getSupabaseClient();
  if (!client) {
    return { ok: false, message: "Supabase is not configured." };
  }
  var result = await client.auth.signInWithPassword({
    email: email,
    password: password
  });
  if (result.error) {
    return { ok: false, message: result.error.message };
  }
  return { ok: true, session: result.data.session };
}

async function ownerSignup(email, password) {
  var client = getSupabaseClient();
  if (!client) {
    return { ok: false, message: "Supabase is not configured." };
  }
  var result = await client.auth.signUp({
    email: email,
    password: password
  });
  if (result.error) {
    return { ok: false, message: result.error.message };
  }
  // If email confirmation is on, session may be null
  if (!result.data.session) {
    return {
      ok: false,
      message:
        "Account created. If login fails, ask admin to disable Confirm email in Supabase Auth settings, then sign in."
    };
  }
  return { ok: true, session: result.data.session };
}

async function ownerLogout() {
  var client = getSupabaseClient();
  if (client) {
    await client.auth.signOut();
  }
  window.location.href = "login.html";
}

async function requireOwnerLogin() {
  var session = await getOwnerSession();
  if (!session) {
    var next = encodeURIComponent(
      window.location.pathname.split("/").pop() || "owner.html"
    );
    window.location.href = "login.html?next=" + next;
    return null;
  }
  return session;
}

function showOwnerBar(email) {
  var bar = document.getElementById("ownerAuthBar");
  if (!bar) return;
  bar.hidden = false;
  var emailEl = document.getElementById("ownerEmailLabel");
  if (emailEl) emailEl.textContent = email || "Owner";
  var logoutBtn = document.getElementById("ownerLogoutBtn");
  if (logoutBtn) {
    logoutBtn.onclick = function () {
      ownerLogout();
    };
  }
}

window.RentEaseAuth = {
  getSupabaseClient: getSupabaseClient,
  getOwnerSession: getOwnerSession,
  ownerLogin: ownerLogin,
  ownerSignup: ownerSignup,
  ownerLogout: ownerLogout,
  requireOwnerLogin: requireOwnerLogin,
  showOwnerBar: showOwnerBar
};
