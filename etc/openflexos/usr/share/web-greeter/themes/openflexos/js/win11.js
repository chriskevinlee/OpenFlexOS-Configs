/* OpenFlexOS Web Greeter 4.x — Windows-style theme.
 * Last user is supplied by last-user.js; per-user session is obtained
 * from LightDM's user.session (typically backed by ~/.dmrc).
 */
(() => {
    "use strict";
    const el = (id) => document.getElementById(id);
    const lightdm = () => window.lightdm;
    let current = null;
    let busy = false;
    let promptType = "password";

    function clock() {
        const now = new Date();
        el("clock").textContent = now.toLocaleTimeString(undefined, {
            hour: "2-digit", minute: "2-digit", hour12: false
        });
        el("date").textContent = now.toLocaleDateString(undefined, {
            weekday: "long", day: "numeric", month: "long"
        });
    }
    clock();
    setInterval(clock, 1000);

    function open() {
        document.body.classList.add("open");
        setTimeout(() => el("password").focus(), 400);
    }
    function close() {
        document.body.classList.remove("open");
        el("password").blur();
    }
    function setPasswordVisibility(visible) {
        const password = el("password");
        // A LightDM text prompt (e.g. OTP) must remain visible.
        password.type = visible || promptType === "text" ? "text" : "password";
        const toggle = el("toggle-password");
        toggle.textContent = visible ? "Hide" : "Show";
        toggle.setAttribute("aria-label", visible ? "Hide password" : "Show password");
        toggle.setAttribute("aria-pressed", String(visible));
        toggle.title = visible ? "Hide password" : "Show password";
    }
    function restoreUserSession(user) {
        const sessions = el("sessions");
        // LightDM exposes the user's previously chosen session when available.
        // Only select an actual installed session, otherwise use the default.
        const available = Array.from(sessions.options).map(option => option.value);
        const preferred = user?.session;
        const defaultSession = lightdm()?.default_session;
        if (preferred && available.includes(preferred)) {
            sessions.value = preferred;
        } else if (defaultSession && available.includes(defaultSession)) {
            sessions.value = defaultSession;
        } else if (available.includes("qtile")) {
            sessions.value = "qtile";
        } else if (available.length) {
            sessions.value = available[0];
        }
    }
    function select(user) {
        if (!user) return;
        current = user;
        busy = false;
        el("name").textContent = user.display_name || user.username;
        const avatar = el("avatar");
        avatar.replaceChildren();
        if (user.image) {
            const image = document.createElement("img");
            image.src = user.image;
            image.alt = "";
            image.onerror = () => { avatar.textContent = "◉"; };
            avatar.append(image);
        } else {
            avatar.textContent = "◉";
        }
        el("password").value = "";
        el("password").disabled = false;
        promptType = "password";
        setPasswordVisibility(false);
        el("status").textContent = "";
        el("status").classList.remove("error");
        el("locked").hidden = !lightdm()?.lock_hint;
        document.querySelectorAll(".user").forEach(button => {
            button.classList.toggle("selected", button.dataset.user === user.username);
        });
        restoreUserSession(user);
        try {
            lightdm()?.cancel_authentication();
            lightdm()?.authenticate(user.username);
        } catch (error) {
            el("status").textContent = "Authentication unavailable";
        }
    }
    function init() {
        const dm = lightdm();
        if (!dm) {
            el("status").textContent = "LightDM interface unavailable";
            return;
        }
        const users = dm.users || [];
        for (const user of users) {
            const button = document.createElement("button");
            button.className = "user";
            button.dataset.user = user.username;
            const image = document.createElement(user.image ? "img" : "span");
            if (user.image) {
                image.src = user.image;
                image.alt = "";
                image.onerror = () => {
                    const fallback = document.createElement("span");
                    fallback.className = "fallback";
                    fallback.textContent = "◉";
                    image.replaceWith(fallback);
                };
            } else {
                image.className = "fallback";
                image.textContent = "◉";
            }
            button.append(image);
            const name = document.createElement("span");
            name.textContent = user.display_name || user.username;
            button.append(name);
            button.addEventListener("click", () => { select(user); open(); });
            el("users").append(button);
        }
        for (const session of dm.sessions || []) {
            const option = document.createElement("option");
            option.value = session.key;
            option.textContent = session.name || session.key;
            el("sessions").append(option);
        }
        // Connect before authenticating so the first prompt cannot be missed.
        dm.authentication_complete.connect(() => {
            busy = false;
            if (dm.is_authenticated) {
                el("status").classList.remove("error");
                el("status").textContent = "Signing in…";
                try {
                    dm.start_session(el("sessions").value || null);
                } catch (error) {
                    el("password").disabled = false;
                    el("status").textContent = "Unable to start session";
                }
            } else {
                el("password").disabled = false;
                el("password").value = "";
                setPasswordVisibility(false);
                el("status").classList.add("error");
                el("status").textContent = window.openflexosInsults?.messageFor(current?.username) || "Incorrect password. Please try again.";
                try { dm.authenticate(current.username); } catch (error) {}
                el("password").focus();
            }
        });
        dm.show_prompt.connect((text, type) => {
            el("password").placeholder = text || "Password";
            promptType = type === "text" ? "text" : "password";
            setPasswordVisibility(false);
            el("password").disabled = false;
            busy = false;
        });
        dm.show_message.connect(text => { el("status").textContent = text || ""; });
        const sleep = el("sleep");
        sleep.hidden = !dm.can_suspend;
        const selected = users.find(user => user.username === window.openflexosLastUser) || users[0];
        select(selected);
    }
    el("lock").addEventListener("click", open);
    el("lock").addEventListener("keydown", open);
    el("back").addEventListener("click", close);
    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && document.body.classList.contains("open")) close();
        else if (!document.body.classList.contains("open") &&
                 !["Shift", "Alt", "Control", "Meta"].includes(event.key)) open();
    });
    el("toggle-password").addEventListener("click", () => {
        const visible = el("toggle-password").getAttribute("aria-pressed") !== "true";
        setPasswordVisibility(visible);
        el("password").focus();
    });
    el("auth").addEventListener("submit", event => {
        event.preventDefault();
        if (!current || busy) return;
        busy = true;
        el("status").classList.remove("error");
        el("status").textContent = "";
        el("password").disabled = true;
        try { lightdm()?.respond(el("password").value); }
        catch (error) {
            busy = false;
            el("password").disabled = false;
            el("status").textContent = "Authentication error";
        }
    });
    el("power").addEventListener("click", () => {
        el("power-options").hidden = !el("power-options").hidden;
    });
    el("sleep").addEventListener("click", () => {
        if (lightdm()?.can_suspend && confirm("Put computer to sleep?")) lightdm().suspend();
    });
    el("restart").addEventListener("click", () => {
        if (lightdm()?.can_restart && confirm("Restart computer?")) lightdm().restart();
    });
    el("shutdown").addEventListener("click", () => {
        if (lightdm()?.can_shutdown && confirm("Shut down computer?")) lightdm().shutdown();
    });
    window.addEventListener("GreeterReady", init);
})();
