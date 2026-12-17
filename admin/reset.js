(function () {
  var t = (location.hash.match(/t=([A-Za-z0-9_-]{20,})/) || [])[1] || "";
  // Remove the token from the address bar and history straight away.
  try { history.replaceState(null, "", location.pathname); } catch (e) {}
  var f = document.getElementById("f"), msg = document.getElementById("msg"), go = document.getElementById("go");
  function say(text, ok) { msg.textContent = text; msg.className = "msg " + (ok ? "ok" : "err"); }
  if (!t) { say("This link is incomplete. Please request a new one on the sign-in page."); go.disabled = true; }
  f.addEventListener("submit", async function (e) {
    e.preventDefault();
    var a = document.getElementById("p1").value, b = document.getElementById("p2").value;
    if (a.length < 12) return say("The new password must be at least 12 characters.");
    if (a !== b) return say("The two passwords are not the same.");
    go.disabled = true; say("Saving…", true);
    try {
      var r = await fetch("/api/admin/reset", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: t, password: a }) });
      var d = await r.json().catch(function () { return {}; });
      if (!r.ok) { go.disabled = false; return say(d.error || "Something went wrong. Please try again."); }
      f.reset(); say("Your new password is saved. You have been signed out everywhere.", true);
      var l = document.createElement("a"); l.href = "/admin/"; l.textContent = "Go to sign in"; msg.appendChild(document.createElement("br")); msg.appendChild(l);
    } catch (x) { go.disabled = false; say("Connection problem. Please try again."); }
  });
})();
