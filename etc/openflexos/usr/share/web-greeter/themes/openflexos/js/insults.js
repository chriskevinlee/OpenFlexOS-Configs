/* Optional per-user wrong-password humour. No authentication logic here. */
(() => {
    "use strict";
    const phrases = {
        mild: [
            "Wrong password. Even Tux is disappointed. 🐧",
            "Oops! Your password seems to have gone on holiday.",
            "Nice try! Unfortunately, the computer disagrees.",
            "Your password took a wrong turn somewhere.",
            "Not quite. Fancy giving it another go?",
            "That password is playing hide and seek.",
            "The penguin says: close, but no fish.",
            "Access denied. The keyboard requests a rematch.",
            "Your password isn't on the guest list.",
            "Oops. The login gremlins say no."
        ],
        savage: [
            "Did you type that with your forehead? 😂",
            "I've seen better guesses from a potato.",
            "Your keyboard deserves a better guessing strategy.",
            "Wrong again. Your password is not a lottery ticket.",
            "That guess had the confidence of a broken printer.",
            "Even a rubber duck would ask for a second opinion.",
            "Your password memory has apparently gone AFK.",
            "Spectacularly wrong. Ten out of ten for enthusiasm.",
            "Access denied. Your keyboard is filing a complaint.",
            "You and that password are clearly not on speaking terms."
        ],
        filthy: [
            "Wrong password, you absolute fucking doughnut.",
            "For fuck's sake, it's a password, not a bloody IQ test.",
            "Access denied. Even your keyboard thinks you're a twat.",
            "Holy shit, did you type that with your arse?",
            "That password was a complete clusterfuck. Try again.",
            "Jesus fucking Christ, how hard is it to remember one password?",
            "Your password's more fucked up than a broken Arch installation.",
            "Authentication failed. Congratulations, you magnificent bellend.",
            "What the fuck was that supposed to be, a password or a sneeze?",
            "Your password memory has gone completely tits up.",
            "Even /dev/null wouldn't accept that pile of bollocks.",
            "You've got the password skills of a pissed-up pigeon.",
            "Wrong again, you glorious little shitshow.",
            "That attempt was shite. Have another go.",
            "Bloody hell, your keyboard's begging for a new owner.",
            "You couldn't unlock a fucking biscuit tin with that guess.",
            "That password is about as useful as a chocolate arsehole.",
            "Oh bollocks. Here we go again.",
            "Access denied, you spectacular muppet.",
            "You absolute weapon. That's not your password.",
            "Fuck me sideways, that guess was terrible.",
            "You've cocked that up beautifully.",
            "Even the login daemon thinks you're taking the piss.",
            "Your brain's gone for a piss and left no forwarding address.",
            "Wrong password. Stop mashing keys like a pissed-off chimp.",
            "That was a steaming pile of authentication bollocks.",
            "Well, shit. That didn't work, did it?",
            "You're making a right arse of this login.",
            "Password rejected. What a fucking surprise.",
            "Congratulations, you've annoyed a computer. Again."
        ],
        linux: [
            "Have you tried sudo remembering-your-password? 🐧",
            "Error 404: password memory not found.",
            "Even the Arch Wiki can't help with that guess.",
            "Authentication failed. Try pacman -S common-sense.",
            "Permission denied: brain cache needs refreshing.",
            "Your password didn't pass the kernel vibe check.",
            "That guess belongs in /dev/null.",
            "Segmentation fault in password recollection.",
            "Have you tried turning your memory off and on again?",
            "Looks like your password needs a systemctl restart."
        ]
    };
    let previous = null;
    function messageFor(username) {
        const all = window.openflexosInsultSettings || {};
        const opts = all[username];
        if (!opts || !opts.enabled) return null;
        const pool = [];
        if (opts.sources?.predefined) {
            for (const mode of (opts.categories || [])) pool.push(...(phrases[mode] || []));
        }
        if (opts.sources?.custom && Array.isArray(opts.custom)) pool.push(...opts.custom);
        if (opts.sources?.internet && Array.isArray(window.openflexosOnlineInsults)) {
            pool.push(...window.openflexosOnlineInsults);
        }
        if (!pool.length) return null;
        const options = pool.length > 1 ? pool.filter(item => item !== previous) : pool;
        const chosen = options[Math.floor(Math.random() * options.length)];
        previous = chosen;
        return chosen;
    }
    window.openflexosInsults = Object.freeze({ messageFor });
})();
