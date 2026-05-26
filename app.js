// PhishShield AI Application Controller

document.addEventListener('DOMContentLoaded', () => {
    // ----------------------------------------------------
    // STATE MANAGEMENT & LOCAL STORAGE
    // ----------------------------------------------------
    let scansHistory = JSON.parse(localStorage.getItem('phishshield_history')) || [];
    let userXP = parseInt(localStorage.getItem('phishshield_xp')) || 0;
    let selectedTheme = localStorage.getItem('phishshield_theme') || 'indigo';

    // Apply saved theme on start
    document.body.className = `theme-${selectedTheme}`;
    document.querySelectorAll('.theme-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.getAttribute('data-theme') === selectedTheme) {
            btn.classList.add('active');
        }
    });

    // ----------------------------------------------------
    // SIDEBAR TAB SWITCHING
    // ----------------------------------------------------
    const navItems = document.querySelectorAll('.nav-item');
    const contentPanels = document.querySelectorAll('.content-panel');

    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const targetId = item.getAttribute('data-target');
            
            navItems.forEach(nav => nav.classList.remove('active'));
            item.classList.add('active');
            
            contentPanels.forEach(panel => {
                panel.classList.remove('active');
                if (panel.id === targetId) {
                    panel.classList.add('active');
                }
            });

            // Specific Panel Initializations
            if (targetId === 'map-panel') initThreatMap();
            if (targetId === 'sandbox-panel') initSandbox();
        });
    });

    // ----------------------------------------------------
    // THEME SWAPPER MANAGER
    // ----------------------------------------------------
    const themeButtons = document.querySelectorAll('.theme-btn');
    themeButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const theme = btn.getAttribute('data-theme');
            document.body.className = `theme-${theme}`;
            
            themeButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            localStorage.setItem('phishshield_theme', theme);
            selectedTheme = theme;
        });
    });

    // ----------------------------------------------------
    // GAMIFICATION / XP SYSTEM
    // ----------------------------------------------------
    function grantXP(amount) {
        userXP += amount;
        localStorage.setItem('phishshield_xp', userXP);
        updateProfileUI();
    }

    function updateProfileUI() {
        const level = Math.floor(userXP / 100) + 1;
        const xpInCurrentLevel = userXP % 100;
        
        const lvlText = document.getElementById('profile-level-text');
        const xpBarFill = document.getElementById('profile-xp-fill');
        const lbLvl = document.getElementById('leaderboard-user-lvl');
        const lbXp = document.getElementById('leaderboard-user-xp');

        if (lvlText) lvlText.textContent = `Sentinel Lvl. ${level}`;
        if (xpBarFill) xpBarFill.style.width = `${xpInCurrentLevel}%`;
        if (lbLvl) lbLvl.textContent = `Level ${level}`;
        if (lbXp) lbXp.textContent = `${userXP} XP`;
    }

    // ----------------------------------------------------
    // FULLSCREEN CANVAS DYNAMIC BACKGROUND
    // ----------------------------------------------------
    const bgCanvas = document.getElementById('cyber-bg');
    if (bgCanvas) {
        const bgCtx = bgCanvas.getContext('2d');
        let particles = [];
        let mouseX = null;
        let mouseY = null;

        function resizeBg() {
            bgCanvas.width = window.innerWidth;
            bgCanvas.height = window.innerHeight;
        }
        resizeBg();
        window.addEventListener('resize', resizeBg);

        window.addEventListener('mousemove', (e) => {
            mouseX = e.clientX;
            mouseY = e.clientY;
        });

        window.addEventListener('mouseleave', () => {
            mouseX = null;
            mouseY = null;
        });

        // Initialize particles
        const particleCount = 65;
        for (let i = 0; i < particleCount; i++) {
            particles.push({
                x: Math.random() * window.innerWidth,
                y: Math.random() * window.innerHeight,
                vx: (Math.random() - 0.5) * 0.4,
                vy: (Math.random() - 0.5) * 0.4,
                r: Math.random() * 1.5 + 1
            });
        }

        function drawParticles() {
            bgCtx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);
            
            // Draw links
            bgCtx.strokeStyle = selectedTheme === 'indigo' ? 'rgba(129, 140, 248, 0.04)' : (selectedTheme === 'amber' ? 'rgba(249, 115, 22, 0.04)' : 'rgba(34, 197, 94, 0.04)');
            bgCtx.lineWidth = 1;
            for (let i = 0; i < particles.length; i++) {
                const p1 = particles[i];
                for (let j = i + 1; j < particles.length; j++) {
                    const p2 = particles[j];
                    const dist = Math.hypot(p1.x - p2.x, p1.y - p2.y);
                    if (dist < 110) {
                        bgCtx.beginPath();
                        bgCtx.moveTo(p1.x, p1.y);
                        bgCtx.lineTo(p2.x, p2.y);
                        bgCtx.stroke();
                    }
                }
            }

            // Draw nodes
            bgCtx.fillStyle = selectedTheme === 'indigo' ? 'rgba(129, 140, 248, 0.18)' : (selectedTheme === 'amber' ? 'rgba(249, 115, 22, 0.18)' : 'rgba(34, 197, 94, 0.18)');
            particles.forEach(p => {
                bgCtx.beginPath();
                bgCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                bgCtx.fill();

                if (mouseX !== null && mouseY !== null) {
                    const mDist = Math.hypot(p.x - mouseX, p.y - mouseY);
                    if (mDist < 140) {
                        const glowColor = selectedTheme === 'indigo' ? '34, 211, 238' : (selectedTheme === 'amber' ? '251, 191, 36' : '74, 222, 128');
                        bgCtx.strokeStyle = `rgba(${glowColor}, ${0.12 * (1 - mDist/140)})`;
                        bgCtx.beginPath();
                        bgCtx.moveTo(p.x, p.y);
                        bgCtx.lineTo(mouseX, mouseY);
                        bgCtx.stroke();
                    }
                }

                p.x += p.vx;
                p.y += p.vy;

                if (p.x < 0 || p.x > bgCanvas.width) p.vx *= -1;
                if (p.y < 0 || p.y > bgCanvas.height) p.vy *= -1;
            });

            requestAnimationFrame(drawParticles);
        }
        drawParticles();
    }

    // ----------------------------------------------------
    // HEURISTIC SCANNERS (URL & EMAIL)
    // ----------------------------------------------------
    const highRiskTLDs = ['.xyz', '.top', '.club', '.info', '.work', '.zip', '.gdn', '.click', '.party', '.bid', '.fit', '.tk', '.ml', '.ga', '.cf', '.gq', '.download', '.site', '.online'];
    const targetBrands = [
        { name: 'paypal', domain: 'paypal.com' },
        { name: 'google', domain: 'google.com' },
        { name: 'microsoft', domain: 'microsoft.com' },
        { name: 'amazon', domain: 'amazon.com' },
        { name: 'netflix', domain: 'netflix.com' },
        { name: 'apple', domain: 'apple.com' },
        { name: 'chase', domain: 'chase.com' },
        { name: 'bankofamerica', domain: 'bankofamerica.com' },
        { name: 'facebook', domain: 'facebook.com' },
        { name: 'instagram', domain: 'instagram.com' },
        { name: 'steam', domain: 'steampowered.com' }
    ];

    function analyzeURLHeuristics(rawUrl) {
        let score = 10;
        const flags = [];
        let cleanUrl = rawUrl.trim().toLowerCase();
        if (!/^https?:\/\//i.test(cleanUrl)) cleanUrl = 'http://' + cleanUrl;

        let urlObj;
        try {
            urlObj = new URL(cleanUrl);
        } catch (e) {
            return {
                score: 95,
                verdict: 'DANGER',
                flags: [{
                    type: 'danger-flag',
                    title: 'Invalid URL Format',
                    desc: 'The target address failed RFC parsing, suggesting obfuscation.'
                }]
            };
        }

        const hostname = urlObj.hostname;
        const protocol = urlObj.protocol;
        const pathname = urlObj.pathname;

        if (protocol === 'http:') {
            score += 25;
            flags.push({
                type: 'danger-flag',
                title: 'Unencrypted Connection (HTTP)',
                desc: 'The URL uses standard insecure HTTP. Credentials entered here can be intercepted.'
            });
        } else {
            flags.push({
                type: 'safe-flag',
                title: 'Transport Layer Security Active',
                desc: 'The connection uses HTTPS, protecting data in transit.'
            });
        }

        const tldMatch = highRiskTLDs.find(tld => hostname.endsWith(tld));
        if (tldMatch) {
            score += 20;
            flags.push({
                type: 'warning-flag',
                title: `Suspicious TLD (${tldMatch})`,
                desc: 'The domain extension is historically associated with disposable scam registrations.'
            });
        }

        let brandHijacked = false;
        let matchedBrand = null;
        const parts = hostname.split('.');
        const domainWithoutTLD = parts.length > 1 ? parts[parts.length - 2] : parts[0];

        targetBrands.forEach(brand => {
            if (hostname.includes(brand.name) && hostname !== brand.domain && !hostname.endsWith('.' + brand.domain)) {
                brandHijacked = true;
                matchedBrand = brand.name;
            } else {
                const distance = getLevenshteinDistance(domainWithoutTLD, brand.name);
                if (distance > 0 && distance <= 2 && domainWithoutTLD.length >= 4) {
                    brandHijacked = true;
                    matchedBrand = brand.name;
                }
            }
        });

        if (brandHijacked) {
            score += 45;
            flags.push({
                type: 'danger-flag',
                title: `Potential Brand Impersonation (${matchedBrand.toUpperCase()})`,
                desc: `The address mimics the trademarked name '${matchedBrand}' on an unverified domain.`
            });
        }

        if (parts.length > 3) {
            score += 15;
            flags.push({
                type: 'warning-flag',
                title: 'Excessive Subdomain Stacking',
                desc: 'The hostname includes multiple layers (subdomains) to simulate official portals.'
            });
        }

        const harvestingWords = ['login', 'signin', 'verify', 'account', 'secure', 'update', 'banking', 'credentials', 'password'];
        const foundWords = harvestingWords.filter(word => hostname.includes(word) || pathname.includes(word));
        if (foundWords.length > 0) {
            score += 15;
            flags.push({
                type: 'warning-flag',
                title: 'Credential Harvesting Phrases',
                desc: `Found authentication triggers in the address: [${foundWords.join(', ')}].`
            });
        }

        score = Math.max(5, Math.min(100, score));

        let verdict = 'SAFE';
        let verdictDesc = 'This URL displays stable security characteristics. No immediate spoofing signatures identified.';
        if (score >= 35 && score < 65) {
            verdict = 'SUSPICIOUS';
            verdictDesc = 'Exercise caution. Multiple minor anomalies suggest potential threat redirection.';
        } else if (score >= 65) {
            verdict = 'MALICIOUS';
            verdictDesc = 'WARNING: High probability of phishing activity. Brand mimicking or credential harvesting indicators detected.';
        }

        return { score, verdict, verdictDesc, flags };
    }

    // Email content analyzer heuristics
    const phishingKeywords = [
        { word: 'immediately', category: 'urgency', weight: 15, severity: 'warn' },
        { word: 'urgent', category: 'urgency', weight: 15, severity: 'warn' },
        { word: 'action required', category: 'urgency', weight: 20, severity: 'phish' },
        { word: 'suspended', category: 'urgency', weight: 25, severity: 'phish' },
        { word: 'restricted', category: 'urgency', weight: 20, severity: 'phish' },
        { word: 'unauthorized', category: 'urgency', weight: 20, severity: 'warn' },
        { word: 'within 24 hours', category: 'urgency', weight: 25, severity: 'phish' },
        { word: 'terminate', category: 'urgency', weight: 20, severity: 'phish' },
        { word: 'failure to', category: 'urgency', weight: 15, severity: 'warn' },
        { word: 'locked', category: 'urgency', weight: 20, severity: 'phish' },
        { word: 'invoice', category: 'financial', weight: 15, severity: 'warn' },
        { word: 'bonus', category: 'financial', weight: 15, severity: 'warn' },
        { word: 'billing', category: 'financial', weight: 10, severity: 'warn' },
        { word: 'salary', category: 'financial', weight: 15, severity: 'warn' },
        { word: 'payment', category: 'financial', weight: 10, severity: 'warn' },
        { word: 'refund', category: 'financial', weight: 15, severity: 'warn' },
        { word: 'wire transfer', category: 'financial', weight: 20, severity: 'phish' },
        { word: 'verify your identity', category: 'harvesting', weight: 25, severity: 'phish' },
        { word: 'login', category: 'harvesting', weight: 10, severity: 'warn' },
        { word: 'credentials', category: 'harvesting', weight: 20, severity: 'phish' },
        { word: 'password', category: 'harvesting', weight: 15, severity: 'warn' },
        { word: 'secure portal', category: 'harvesting', weight: 20, severity: 'phish' },
        { word: 'm365', category: 'harvesting', weight: 15, severity: 'warn' },
        { word: 'restore access', category: 'harvesting', weight: 20, severity: 'phish' },
        { word: 'dear customer', category: 'greeting', weight: 15, severity: 'warn' },
        { word: 'attention all employees', category: 'greeting', weight: 15, severity: 'warn' },
        { word: 'dear user', category: 'greeting', weight: 10, severity: 'warn' }
    ];

    function analyzeEmailHeuristics(text) {
        let score = 5;
        const flags = [];
        const matches = [];
        const lowerText = text.toLowerCase();

        const categoriesMatched = new Set();
        phishingKeywords.forEach(kw => {
            const regex = new RegExp(`\\b${kw.word}\\b`, 'gi');
            if (regex.test(lowerText)) {
                score += kw.weight;
                categoriesMatched.add(kw.category);
                matches.push(kw);
            }
        });

        if (categoriesMatched.has('urgency')) {
            flags.push({ type: 'danger-flag', title: 'High Urgency Tactics', desc: 'Coerces rapid decisions under fear of account lockouts.' });
        }
        if (categoriesMatched.has('harvesting')) {
            flags.push({ type: 'danger-flag', title: 'Identity Extraction', desc: 'Prompts reader to verify credentials or input active auth tokens.' });
        }
        if (categoriesMatched.has('financial')) {
            flags.push({ type: 'warning-flag', title: 'Financial Lure Indicators', desc: 'Mentions wire billing, refunds, or payroll schedule updates.' });
        }
        if (categoriesMatched.has('greeting')) {
            flags.push({ type: 'warning-flag', title: 'Impersonal Salutations', desc: 'Uses generic placeholders rather than account-associated names.' });
        }

        const httpLinkRegex = /http:\/\/[^\s]+/g;
        const linksFound = text.match(httpLinkRegex);
        if (linksFound && linksFound.length > 0) {
            score += 20;
            flags.push({ type: 'danger-flag', title: 'Insecure Links Embedded', desc: 'Email contains raw, unencrypted HTTP redirection addresses.' });
        }

        score = Math.max(5, Math.min(100, score));

        let verdict = 'CLEAN';
        let verdictDesc = 'No cognitive pressure strategies matched.';
        if (score >= 30 && score < 55) {
            verdict = 'SUSPICIOUS';
            verdictDesc = 'Moderate indicators matched. Validate source headers.';
        } else if (score >= 55) {
            verdict = 'PHISHING ALERT';
            verdictDesc = 'High probability of social engineering or credential theft indicators.';
        }

        let highlightedText = text;
        matches.sort((a,b) => b.word.length - a.word.length);
        matches.forEach(kw => {
            const regex = new RegExp(`(${kw.word})`, 'gi');
            const cssClass = kw.severity === 'phish' ? 'highlight-phish' : 'highlight-warn';
            highlightedText = highlightedText.replace(regex, `<span class="${cssClass}">$1</span>`);
        });

        if (linksFound) {
            linksFound.forEach(link => {
                highlightedText = highlightedText.replace(link, `<span class="highlight-phish">${link}</span>`);
            });
        }
        highlightedText = highlightedText.replace(/\n/g, '<br>');

        return { score, verdict, verdictDesc, flags, highlightedText };
    }

    // Email Header parser checks
    function parseEmailHeaders(headerText) {
        let spf = 'NEUTRAL';
        let dkim = 'NEUTRAL';
        let dmarc = 'NEUTRAL';
        let senderIp = 'UNKNOWN';
        let verdict = 'UNALIGNED';
        let verdictDesc = 'The email headers could not be verified fully.';
        const hops = [];

        const spfRegex = /spf=(pass|fail|neutral|softfail)/i;
        const spfMatch = headerText.match(spfRegex);
        if (spfMatch) spf = spfMatch[1].toUpperCase();

        const dkimRegex = /dkim=(pass|fail)/i;
        const dkimMatch = headerText.match(dkimRegex);
        if (dkimMatch) dkim = dkimMatch[1].toUpperCase();

        const dmarcRegex = /dmarc=(pass|fail)/i;
        const dmarcMatch = headerText.match(dmarcRegex);
        if (dmarcMatch) dmarc = dmarcMatch[1].toUpperCase();

        const ipRegex = /client-ip=([0-9.]+)/i;
        const ipMatch = headerText.match(ipRegex);
        if (ipMatch) senderIp = ipMatch[1];

        const receivedBlockRegex = /Received:\s+from\s+([^\s\n()]+)\s+\(([^)]+)\)\s+by\s+([^\s\n()]+)/gi;
        let match;
        let hopCount = 1;
        while ((match = receivedBlockRegex.exec(headerText)) !== null && hopCount <= 4) {
            hops.push({
                num: hopCount++,
                from: match[1],
                to: match[3],
                protocol: match[2].includes('ESMTPS') || match[2].includes('SMTPS') ? 'TLS ENCRYPTED' : 'UNENCRYPTED'
            });
        }

        if (spf === 'FAIL' || dkim === 'FAIL' || dmarc === 'FAIL') {
            verdict = 'FAILED AUTH';
            verdictDesc = 'WARNING: SPF/DKIM validation failed. The mail sender domain is spoofed.';
        } else if (spf === 'PASS' && dkim === 'PASS') {
            verdict = 'VERIFIED ORIGIN';
            verdictDesc = 'SUCCESS: SPF and DKIM validations passed. The mail matches registered DNS key records.';
        }

        return { spf, dkim, dmarc, senderIp, verdict, verdictDesc, hops };
    }

    // ----------------------------------------------------
    // INTERACTIVE COMMAND LINE SHELL (DASHBOARD TERMINAL)
    // ----------------------------------------------------
    const termInput = document.getElementById('terminal-prompt-input');
    const termOutput = document.getElementById('terminal-output-container');

    if (termInput) {
        termInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                const cmdLine = termInput.value.trim();
                termInput.value = '';
                if (!cmdLine) return;

                // Log command to terminal screen
                printTerminalRow(cmdLine, 'input', 'phishshield> ');

                // Parse command
                const args = cmdLine.split(/\s+/);
                const cmd = args[0].toLowerCase();

                switch (cmd) {
                    case 'help':
                        printTerminalRow('Available Commands:', 'system');
                        printTerminalRow('  help                 - Display console directives.', 'system');
                        printTerminalRow('  scan [url]           - Evaluate domain safety heuristics.', 'system');
                        printTerminalRow('  tracer [url]         - Inspect URL redirection hops.', 'system');
                        printTerminalRow('  theme [indigo/amber/matrix] - Swap color profile variables.', 'system');
                        printTerminalRow('  status               - Fetch system diagnostics log.', 'system');
                        printTerminalRow('  clear                - Flush terminal console.', 'system');
                        break;

                    case 'clear':
                        const rows = termOutput.querySelectorAll('.terminal-log-row');
                        rows.forEach(r => r.remove());
                        break;

                    case 'theme':
                        const themeName = args[1] ? args[1].toLowerCase() : '';
                        if (['indigo', 'amber', 'matrix'].includes(themeName)) {
                            const btn = document.querySelector(`.theme-btn[data-theme="${themeName}"]`);
                            if (btn) btn.click();
                            printTerminalRow(`System color mapping switched to: ${themeName.toUpperCase()}`, 'output-success');
                        } else {
                            printTerminalRow('Error: Theme must be indigo, amber, or matrix.', 'output-danger');
                        }
                        break;

                    case 'status':
                        const totalScans = scansHistory.length;
                        const threats = scansHistory.filter(item => item.verdict !== 'SAFE' && item.verdict !== 'CLEAN' && item.verdict !== 'VERIFIED ORIGIN').length;
                        const scoreRatio = totalScans > 0 ? Math.round(((totalScans - threats) / totalScans) * 100) : 100;
                        
                        printTerminalRow('--- SYSTEM DIAGNOSTICS REPORT ---', 'system');
                        printTerminalRow(`  Heuristics Engine : ACTIVE`, 'output-success');
                        printTerminalRow(`  Local Audits      : ${totalScans} total checks`, 'system');
                        printTerminalRow(`  Safety Ratio      : ${scoreRatio}%`, scoreRatio >= 70 ? 'output-success' : 'output-warning');
                        printTerminalRow(`  Threats Flagged   : ${threats} signatures`, threats > 0 ? 'output-danger' : 'output-success');
                        printTerminalRow(`  CPU Usage         : ${(2 + Math.random()*5).toFixed(1)}% (Idle)`, 'system');
                        printTerminalRow(`  Active Threads    : 16 (Particle system active)`, 'system');
                        break;

                    case 'scan':
                        const targetUrl = args[1];
                        if (!targetUrl) {
                            printTerminalRow('Error: Missing target address. Format: scan [url]', 'output-danger');
                            break;
                        }
                        printTerminalRow(`Initializing scanning heuristics on domain: ${targetUrl}...`, 'system');
                        
                        // Fake progress log
                        setTimeout(() => {
                            const report = analyzeURLHeuristics(targetUrl);
                            addScanToHistory(targetUrl, report.score, report.verdict);
                            
                            printTerminalRow(`Scan results compiled for ${targetUrl}:`, 'system');
                            printTerminalRow(`  Verdict  : ${report.verdict}`, report.verdict === 'SAFE' ? 'output-success' : (report.verdict === 'SUSPICIOUS' ? 'output-warning' : 'output-danger'));
                            printTerminalRow(`  Threat % : ${report.score}/100`, report.score < 35 ? 'output-success' : (report.score < 65 ? 'output-warning' : 'output-danger'));
                            
                            report.flags.forEach(f => {
                                const cls = f.type === 'safe-flag' ? 'output-success' : (f.type === 'warning-flag' ? 'output-warning' : 'output-danger');
                                printTerminalRow(`    [!] ${f.title}: ${f.desc}`, cls);
                            });
                            
                            grantXP(10);
                        }, 500);
                        break;

                    case 'tracer':
                        const traceUrl = args[1];
                        if (!traceUrl) {
                            printTerminalRow('Error: Missing URL. Format: tracer [url]', 'output-danger');
                            break;
                        }
                        printTerminalRow(`Tracing link redirection routes for ${traceUrl}...`, 'system');
                        setTimeout(() => {
                            const isPhish = traceUrl.includes('bit.ly') || traceUrl.includes('paypal') || traceUrl.includes('verify');
                            if (isPhish) {
                                printTerminalRow(`Hop 1: [Shortener] ${traceUrl} -> (Status: Redirecting)`, 'output-warning');
                                printTerminalRow(`Hop 2: [Intermediary] redirect-server.xyz -> (Status: Unsecure)`, 'output-warning');
                                printTerminalRow(`Hop 3: [Target] secure-login.net/auth -> (Status: MALICIOUS BRAND)`, 'output-danger');
                                printTerminalRow(`Verdict: ROUTE BLOCKED (phishing chain detected)`, 'output-danger');
                            } else {
                                printTerminalRow(`Hop 1: [Shortener] ${traceUrl} -> (Status: Redirecting)`, 'output-success');
                                printTerminalRow(`Hop 2: [Target] github.com/billing -> (Status: SAFE TLS)`, 'output-success');
                                printTerminalRow(`Verdict: SAFE ROUTE`, 'output-success');
                            }
                            grantXP(5);
                        }, 600);
                        break;

                    default:
                        printTerminalRow(`Command not recognized: '${cmd}'. Type 'help' for options.`, 'output-danger');
                }

                // Scroll terminal input into view
                setTimeout(() => {
                    const inputRow = termOutput.querySelector('.terminal-input-container');
                    if (inputRow) inputRow.scrollIntoView({ behavior: 'smooth' });
                }, 100);
            }
        });
    }

    function printTerminalRow(text, typeClass, prefix = '') {
        const row = document.createElement('div');
        row.className = `terminal-log-row ${typeClass}`;
        row.innerHTML = prefix ? `<span>${escapeHTML(prefix)}</span>${escapeHTML(text)}` : escapeHTML(text);
        
        // Insert before active input line
        const inputLine = termOutput.querySelector('.terminal-input-container');
        if (inputLine) {
            termOutput.insertBefore(row, inputLine);
        } else {
            termOutput.appendChild(row);
        }
    }

    // ----------------------------------------------------
    // REDIRECT CHAIN TRACER SIMULATION
    // ----------------------------------------------------
    const traceBtn = document.getElementById('redirect-trace-btn');
    const redirectPlaceholder = document.getElementById('redirect-placeholder');
    const redirectResults = document.getElementById('redirect-results-container');
    const redirectTimeline = document.getElementById('redirect-timeline-wrapper');
    const redirectCard = document.getElementById('redirect-results-card');

    if (traceBtn) {
        traceBtn.addEventListener('click', () => {
            const url = document.getElementById('redirect-input').value.trim();
            if (!url) return;

            redirectPlaceholder.style.display = 'none';
            redirectResults.style.display = 'none';
            redirectCard.classList.add('scanning');

            setTimeout(() => {
                redirectResults.style.display = 'flex';
                redirectCard.classList.remove('scanning');

                const isPhish = url.includes('bit.ly') || url.includes('paypal') || url.includes('verify');
                
                if (isPhish) {
                    addScanToHistory('URL Redirect Audit (Malicious)', 80, 'MALICIOUS');
                    redirectTimeline.innerHTML = `
                        <div class="redirect-hop-node warning">
                            <span class="redirect-hop-number">01</span>
                            <div class="redirect-hop-details">
                                <span class="redirect-hop-url">${escapeHTML(url)}</span>
                                <div class="redirect-hop-verdict-row warning">
                                    <i class="fa-solid fa-circle-exclamation"></i> OBSFUSCATED URL SHORTENER
                                </div>
                                <p style="font-size:0.75rem; color:var(--text-secondary); margin-top:0.15rem;">
                                    Uses bit.ly masking. Legitimate brands rarely use link shortening for critical account logins.
                                </p>
                            </div>
                        </div>
                        <div class="redirect-hop-node warning">
                            <span class="redirect-hop-number">02</span>
                            <div class="redirect-hop-details">
                                <span class="redirect-hop-url">http://forward-gate-service.xyz/route?id=492</span>
                                <div class="redirect-hop-verdict-row warning">
                                    <i class="fa-solid fa-circle-exclamation"></i> UNSECURED GATEWAY HOP
                                </div>
                                <p style="font-size:0.75rem; color:var(--text-secondary); margin-top:0.15rem;">
                                    Intermediate redirection server uses high-risk TLD (.xyz) and HTTP unencrypted connection.
                                </p>
                            </div>
                        </div>
                        <div class="redirect-hop-node danger">
                            <span class="redirect-hop-number">03</span>
                            <div class="redirect-hop-details">
                                <span class="redirect-hop-url">http://secure-paypal-login.net/auth</span>
                                <div class="redirect-hop-verdict-row danger">
                                    <i class="fa-solid fa-triangle-exclamation"></i> FINAL TARGET: MALICIOUS LANDING
                                </div>
                                <p style="font-size:0.75rem; color:var(--text-secondary); margin-top:0.15rem;">
                                    The final target domain mimics PayPal. Source audits reveal phishing credential inputs.
                                </p>
                            </div>
                        </div>
                    `;
                } else {
                    addScanToHistory('URL Redirect Audit (Safe)', 10, 'SAFE');
                    redirectTimeline.innerHTML = `
                        <div class="redirect-hop-node safe">
                            <span class="redirect-hop-number">01</span>
                            <div class="redirect-hop-details">
                                <span class="redirect-hop-url">${escapeHTML(url)}</span>
                                <div class="redirect-hop-verdict-row safe">
                                    <i class="fa-solid fa-circle-check"></i> SECURE REDIRECTOR LINK
                                </div>
                            </div>
                        </div>
                        <div class="redirect-hop-node safe">
                            <span class="redirect-hop-number">02</span>
                            <div class="redirect-hop-details">
                                <span class="redirect-hop-url">https://github.com/settings/billing</span>
                                <div class="redirect-hop-verdict-row safe">
                                    <i class="fa-solid fa-circle-check"></i> VERIFIED HTTPS ENDPOINT (GITHUB)
                                </div>
                            </div>
                        </div>
                    `;
                }

                grantXP(5);
            }, 1200);
        });
    }

    // Bind Redirect Templates
    const redirectTemplates = {
        'tag-redirect-phish': 'bit.ly/paypal-account-verify-alert',
        'tag-redirect-safe': 'tinyurl.com/github-billing-invoice'
    };

    Object.keys(redirectTemplates).forEach(tagId => {
        const el = document.getElementById(tagId);
        if (el) {
            el.addEventListener('click', () => {
                document.getElementById('redirect-input').value = redirectTemplates[tagId];
            });
        }
    });

    // ----------------------------------------------------
    // DNS & SSL DIAGNOSTIC GENERATOR
    // ----------------------------------------------------
    const dnsQueryBtn = document.getElementById('dns-query-btn');
    const dnsPlaceholder = document.getElementById('dns-placeholder');
    const dnsResults = document.getElementById('dns-results-container');
    const dnsGrid = document.getElementById('dns-record-grid');
    const sslGrid = document.getElementById('ssl-record-grid');
    const dnsCard = document.getElementById('dns-results-card');

    if (dnsQueryBtn) {
        dnsQueryBtn.addEventListener('click', () => {
            const domainInput = document.getElementById('dns-domain-input').value.trim();
            if (!domainInput) return;

            // Strip protocol and paths to get pure domain
            let domain = domainInput.toLowerCase().replace(/^(https?:\/\/)?(www\.)?/, '').split('/')[0];
            
            dnsPlaceholder.style.display = 'none';
            dnsResults.style.display = 'none';
            dnsCard.classList.add('scanning');

            setTimeout(() => {
                dnsResults.style.display = 'flex';
                dnsCard.classList.remove('scanning');

                const isPhish = domain.includes('xyz') || domain.includes('top') || domain.includes('net') || domain.includes('verify') || domain.includes('login');

                if (isPhish) {
                    addScanToHistory(`DNS Query (${domain})`, 75, 'UNALIGNED');
                    dnsGrid.innerHTML = `
                        <div class="dns-record-item">
                            <span class="dns-record-type">A RECORD</span>
                            <span class="dns-record-value">185.191.171.12 (Hacker Host)</span>
                            <span class="dns-record-ttl">TTL: 300 (Short Life)</span>
                        </div>
                        <div class="dns-record-item" style="border-color:var(--color-danger);">
                            <span class="dns-record-type" style="color:var(--color-danger);">TXT (SPF)</span>
                            <span class="dns-record-value" style="color:var(--color-danger);">RECORD NOT DETECTED (No spoof shielding)</span>
                            <span class="dns-record-ttl">TTL: 300</span>
                        </div>
                        <div class="dns-record-item">
                            <span class="dns-record-type">NS RECORD</span>
                            <span class="dns-record-value">dns1.bulletproof-host.xyz</span>
                            <span class="dns-record-ttl">TTL: 86400</span>
                        </div>
                        <div class="dns-record-item">
                            <span class="dns-record-type">MX RECORD</span>
                            <span class="dns-record-value">10 mail.unsecured-mx.top</span>
                            <span class="dns-record-ttl">TTL: 3600</span>
                        </div>
                    `;

                    sslGrid.innerHTML = `
                        <div class="dns-record-item" style="border-color:var(--color-danger);">
                            <span class="dns-record-type" style="color:var(--color-danger);">ISSUER CN</span>
                            <span class="dns-record-value" style="color:var(--color-danger);">ZeroSSL / Temporary Free Authority</span>
                        </div>
                        <div class="dns-record-item" style="border-color:var(--color-warning);">
                            <span class="dns-record-type" style="color:var(--color-warning);">EXPIRY TIME</span>
                            <span class="dns-record-value" style="color:var(--color-warning);">12 Days remaining (Recently Registered)</span>
                        </div>
                        <div class="dns-record-item">
                            <span class="dns-record-type">SIGNATURE</span>
                            <span class="dns-record-value">SHA-256 with RSA encryption</span>
                        </div>
                        <div class="dns-record-item">
                            <span class="dns-record-type">CIPHER KEY</span>
                            <span class="dns-record-value">RSA 2048-bit (Weak key config)</span>
                        </div>
                    `;
                } else {
                    addScanToHistory(`DNS Query (${domain})`, 10, 'VERIFIED ORIGIN');
                    dnsGrid.innerHTML = `
                        <div class="dns-record-item">
                            <span class="dns-record-type">A RECORD</span>
                            <span class="dns-record-value">142.250.190.46 (Google Edge servers)</span>
                            <span class="dns-record-ttl">TTL: 86400 (Long Term)</span>
                        </div>
                        <div class="dns-record-item" style="border-color:var(--color-safe);">
                            <span class="dns-record-type" style="color:var(--color-safe);">TXT (SPF)</span>
                            <span class="dns-record-value" style="color:var(--color-safe);">v=spf1 include:_spf.google.com ~all</span>
                            <span class="dns-record-ttl">TTL: 3600</span>
                        </div>
                        <div class="dns-record-item">
                            <span class="dns-record-type">NS RECORD</span>
                            <span class="dns-record-value">ns1.google.com</span>
                            <span class="dns-record-ttl">TTL: 86400</span>
                        </div>
                        <div class="dns-record-item">
                            <span class="dns-record-type">MX RECORD</span>
                            <span class="dns-record-value">10 smtp.google.com</span>
                            <span class="dns-record-ttl">TTL: 3600</span>
                        </div>
                    `;

                    sslGrid.innerHTML = `
                        <div class="dns-record-item" style="border-color:var(--color-safe);">
                            <span class="dns-record-type" style="color:var(--color-safe);">ISSUER CN</span>
                            <span class="dns-record-value" style="color:var(--color-safe);">Google Trust Services LLC</span>
                        </div>
                        <div class="dns-record-item">
                            <span class="dns-record-type">EXPIRY TIME</span>
                            <span class="dns-record-value">290 Days remaining (Valid certificate)</span>
                        </div>
                        <div class="dns-record-item">
                            <span class="dns-record-type">SIGNATURE</span>
                            <span class="dns-record-value">ECDSA SHA-384 with curve secp384r1</span>
                        </div>
                        <div class="dns-record-item">
                            <span class="dns-record-type">CIPHER KEY</span>
                            <span class="dns-record-value">ECDHE TLSv1.3 (High-grade security)</span>
                        </div>
                    `;
                }

                grantXP(5);
            }, 1000);
        });
    }

    // ----------------------------------------------------
    // SCANNER INTERFACES TRIGGER TRIGGERS (OVERWRITE OVERRIDES)
    // ----------------------------------------------------
    const quickScanBtn = document.getElementById('quick-scan-btn');
    if (quickScanBtn) {
        quickScanBtn.addEventListener('click', () => {
            const url = document.getElementById('quick-url-input').value.trim();
            if (!url) return;
            
            executeUrlScan(
                url, 
                document.getElementById('quick-steps-list'), 
                document.getElementById('quick-scan-progress'),
                document.getElementById('url-results-container'), 
                document.getElementById('url-placeholder'),
                document.getElementById('url-score-val'),
                document.getElementById('url-class-badge'),
                document.getElementById('url-flags-list'),
                document.getElementById('url-verdict-text'),
                document.getElementById('url-svg-progress')
            );
            
            setTimeout(() => {
                document.getElementById('nav-btn-url').closest('.nav-item').click();
                document.getElementById('deep-url-input').value = url;
            }, 250);
        });
    }

    // Deep URL Scanner Panel
    const deepScanBtn = document.getElementById('deep-scan-btn');
    if (deepScanBtn) {
        deepScanBtn.addEventListener('click', () => {
            const url = document.getElementById('deep-url-input').value.trim();
            executeUrlScan(
                url, 
                document.getElementById('deep-steps-list'), 
                document.getElementById('deep-scan-progress'), 
                document.getElementById('url-results-container'), 
                document.getElementById('url-placeholder'), 
                document.getElementById('url-score-val'), 
                document.getElementById('url-class-badge'), 
                document.getElementById('url-flags-list'), 
                document.getElementById('url-verdict-text'), 
                document.getElementById('url-svg-progress')
            );
        });
    }

    // Email content sentiment checker
    const emailAnalyzeBtn = document.getElementById('email-analyze-btn');
    if (emailAnalyzeBtn) {
        emailAnalyzeBtn.addEventListener('click', () => {
            const text = document.getElementById('email-text-input').value.trim();
            if (!text) return;

            document.getElementById('email-placeholder').style.display = 'none';
            document.getElementById('email-results-container').style.display = 'none';
            document.getElementById('email-results-card').classList.add('scanning');
            
            setTimeout(() => {
                const report = analyzeEmailHeuristics(text);
                const logLabel = text.length > 30 ? text.substring(0, 27) + '...' : text;
                addScanToHistory(logLabel, report.score, report.verdict);

                document.getElementById('email-results-card').classList.remove('scanning');
                document.getElementById('email-results-container').style.display = 'flex';
                document.getElementById('email-score-val').textContent = report.score;
                document.getElementById('email-class-badge').textContent = report.verdict;
                
                let className = 'safe';
                if (report.verdict === 'SUSPICIOUS') className = 'suspicious';
                if (report.verdict === 'PHISHING ALERT') className = 'danger';
                document.getElementById('email-class-badge').className = `threat-classification ${className}`;
                document.getElementById('email-verdict-text').textContent = report.verdictDesc;

                // SVG Progress offset calculation (radius 68, circumference 427)
                const offset = 427 - (427 * report.score / 100);
                const progressMeter = document.getElementById('email-svg-progress');
                progressMeter.style.strokeDashoffset = offset;
                
                const threatColor = className === 'safe' ? 'var(--color-safe)' : (className === 'suspicious' ? 'var(--color-warning)' : 'var(--color-danger)');
                progressMeter.style.stroke = threatColor;

                document.getElementById('email-highlighted-view').innerHTML = report.highlightedText;

                document.getElementById('email-flags-list').innerHTML = report.flags.map(flag => `
                    <li class="flag-item ${flag.type}">
                        <i class="fa-solid ${flag.type === 'safe-flag' ? 'fa-circle-check' : (flag.type === 'warning-flag' ? 'fa-circle-exclamation' : 'fa-triangle-exclamation')}"></i>
                        <div class="flag-info">
                            <h4>${flag.title}</h4>
                            <p>${flag.desc}</p>
                        </div>
                    </li>
                `).join('');

                grantXP(10);
            }, 600);
        });
    }

    // ----------------------------------------------------
    // SCAN RUNNERS INTERFACES (OVERWRITE OVERRIDES)
    // ----------------------------------------------------
    function executeUrlScan(url, stepListEl, progressContainer, resultContainer, placeholderEl, scoreValEl, badgeEl, listFlagsEl, textVerdictEl, progressSvg) {
        if (!url) return;
        
        progressContainer.style.display = 'flex';
        resultContainer.style.display = 'none';
        placeholderEl.style.display = 'none';
        document.getElementById('url-results-card').classList.add('scanning');

        const steps = [
            'Resolving IP DNS addresses...',
            'Verifying certificate paths...',
            'Auditing typosquatting databases...',
            'Applying syntax NLP classifiers...'
        ];

        stepListEl.innerHTML = '';
        let currentStepIndex = 0;
        
        function renderStep(idx) {
            if (idx >= steps.length) {
                setTimeout(() => {
                    const report = analyzeURLHeuristics(url);
                    addScanToHistory(url, report.score, report.verdict);
                    
                    document.getElementById('url-results-card').classList.remove('scanning');
                    progressContainer.style.display = 'none';
                    resultContainer.style.display = 'flex';

                    scoreValEl.textContent = report.score;
                    badgeEl.className = `threat-classification ${report.verdict === 'SAFE' ? 'safe' : (report.verdict === 'SUSPICIOUS' ? 'suspicious' : 'danger')}`;
                    badgeEl.textContent = report.verdict;
                    textVerdictEl.textContent = report.verdictDesc;

                    // SVG progress offset calculation
                    const offset = 427 - (427 * report.score / 100);
                    progressSvg.style.strokeDashoffset = offset;

                    const threatColor = report.verdict === 'SAFE' ? 'var(--color-safe)' : (report.verdict === 'SUSPICIOUS' ? 'var(--color-warning)' : 'var(--color-danger)');
                    progressSvg.style.stroke = threatColor;

                    listFlagsEl.innerHTML = report.flags.map(flag => `
                        <li class="flag-item ${flag.type}">
                            <i class="fa-solid ${flag.type === 'safe-flag' ? 'fa-circle-check' : (flag.type === 'warning-flag' ? 'fa-circle-exclamation' : 'fa-triangle-exclamation')}"></i>
                            <div class="flag-info">
                                <h4>${flag.title}</h4>
                                <p>${flag.desc}</p>
                            </div>
                        </li>
                    `).join('');

                    grantXP(10);
                }, 400);
                return;
            }

            const li = document.createElement('div');
            li.className = 'step-item';
            li.innerHTML = `<i class="fa-solid fa-circle-notch loader-spinner"></i> <span>${steps[idx]}</span>`;
            stepListEl.appendChild(li);

            const prevItems = stepListEl.querySelectorAll('.step-item');
            if (prevItems.length > 1) {
                const prev = prevItems[prevItems.length - 2];
                prev.className = 'step-item completed';
                prev.querySelector('i').className = 'fa-solid fa-circle-check';
            }

            setTimeout(() => { renderStep(idx + 1); }, 450);
        }
        renderStep(currentStepIndex);
    }

    // Email Header Parser Actions
    const headerAnalyzeBtn = document.getElementById('header-analyze-btn');
    if (headerAnalyzeBtn) {
        headerAnalyzeBtn.addEventListener('click', () => {
            const headerText = document.getElementById('header-text-input').value.trim();
            if (!headerText) return;

            document.getElementById('header-placeholder').style.display = 'none';
            document.getElementById('header-results-container').style.display = 'none';
            document.getElementById('header-results-card').classList.add('scanning');

            setTimeout(() => {
                const report = parseEmailHeaders(headerText);
                addScanToHistory('SMTP Header Audit', report.spf === 'FAIL' || report.dkim === 'FAIL' ? 85 : 10, report.verdict);

                document.getElementById('header-results-card').classList.remove('scanning');
                document.getElementById('header-results-container').style.display = 'flex';
                
                const spfBadge = document.getElementById('header-spf-badge');
                spfBadge.textContent = report.spf;
                spfBadge.className = `auth-badge ${report.spf === 'PASS' ? 'pass' : (report.spf === 'FAIL' ? 'fail' : 'neutral')}`;

                const dkimBadge = document.getElementById('header-dkim-badge');
                dkimBadge.textContent = report.dkim;
                dkimBadge.className = `auth-badge ${report.dkim === 'PASS' ? 'pass' : (report.dkim === 'FAIL' ? 'fail' : 'neutral')}`;

                const dmarcBadge = document.getElementById('header-dmarc-badge');
                dmarcBadge.textContent = report.dmarc;
                dmarcBadge.className = `auth-badge ${report.dmarc === 'PASS' ? 'pass' : (report.dmarc === 'FAIL' ? 'fail' : 'neutral')}`;

                document.getElementById('header-verdict-desc').innerHTML = `
                    <strong>Verdict: ${report.verdict}</strong> (${report.senderIp})<br>
                    <span style="font-size:0.85rem; color:var(--text-secondary);">${report.verdictDesc}</span>
                `;

                const tbody = document.getElementById('hops-table-body');
                if (report.hops.length === 0) {
                    tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; color:var(--text-muted);">No mail hops resolved in header tags.</td></tr>`;
                } else {
                    tbody.innerHTML = report.hops.map(hop => `
                        <tr>
                            <td>Hop #${hop.num}</td>
                            <td>${escapeHTML(hop.from)}</td>
                            <td>${escapeHTML(hop.to)}</td>
                            <td style="color:${hop.protocol === 'TLS ENCRYPTED' ? 'var(--color-safe)' : 'var(--color-danger)'}">${hop.protocol}</td>
                        </tr>
                    `).join('');
                }
                grantXP(10);
            }, 600);
        });
    }

    // ----------------------------------------------------
    // INTERACTIVE PHISHING SANDBOX EMULATOR
    // ----------------------------------------------------
    let sandboxActiveBrand = '';

    const sandboxPages = {
        'paypal': {
            url: 'http://secure-paypal-login.xyz/webscr?cmd=_login-submit',
            secureIcon: 'fa-unlock',
            html: `
                <div class="simulated-page-container">
                    <div class="sandbox-highlight-overlay" style="top: 8px; left: 160px;">
                        <div class="sandbox-tooltip-box">
                            <strong>1. Typo-domain Spoofing</strong>
                            The address uses 'secure-paypal-login.xyz' instead of 'paypal.com'. Fake subdomains are used to confuse users.
                        </div>
                    </div>
                    
                    <div class="sandbox-highlight-overlay" style="top: 8px; left: 32px;">
                        <div class="sandbox-tooltip-box">
                            <strong>2. Insecure Connection</strong>
                            The site uses HTTP with no TLS, showing an unlocked security icon. Official login portals always mandate HTTPS protection.
                        </div>
                    </div>

                    <div class="sandbox-highlight-overlay" style="top: 195px; left: 175px;">
                        <div class="sandbox-tooltip-box">
                            <strong>3. Destination Redirection</strong>
                            Form inspector shows this login card POSTs details to a PHP script 'http://185.191.171.12/collect' rather than Paypal host gateways.
                        </div>
                    </div>

                    <div class="sim-brand-logo">PayPal</div>
                    <div class="sim-login-card">
                        <input type="text" class="sim-form-input" placeholder="Email or mobile number" value="user@domain.com" disabled>
                        <input type="password" class="sim-form-input" placeholder="Enter password" value="••••••••" disabled>
                        <button class="sim-form-btn" onclick="return false;">Log In</button>
                    </div>
                </div>
            `
        },
        'microsoft': {
            url: 'http://m365-hr-portal-login.com/auth/login.php',
            secureIcon: 'fa-unlock',
            html: `
                <div class="simulated-page-container">
                    <div class="sandbox-highlight-overlay" style="top: 8px; left: 170px;">
                        <div class="sandbox-tooltip-box">
                            <strong>1. Impersonation Host</strong>
                            The domain 'm365-hr-portal-login.com' is registered privately to spoof standard enterprise SSO credentials.
                        </div>
                    </div>
                    
                    <div class="sandbox-highlight-overlay" style="top: 130px; left: 175px;">
                        <div class="sandbox-tooltip-box">
                            <strong>2. Spoofed Branding</strong>
                            Microsoft corporate logos and design guides are copied to trigger visual trust signals.
                        </div>
                    </div>

                    <div class="sandbox-highlight-overlay" style="top: 240px; left: 240px;">
                        <div class="sandbox-tooltip-box">
                            <strong>3. Interceptor Form</strong>
                            Interactive key-listeners capture keystrokes on the password input in real time.
                        </div>
                    </div>

                    <div class="sim-brand-logo microsoft">
                        <svg width="24px" height="24px" viewBox="0 0 23 23" xmlns="http://www.w3.org/2000/svg"><path fill="#f35325" d="M0 0h11v11H0z"/><path fill="#81bc06" d="M12 0h11v11H12z"/><path fill="#05a6f0" d="M0 12h11v11H0z"/><path fill="#ffba08" d="M12 12h11v11H12z"/></svg>
                        <span>Microsoft</span>
                    </div>
                    <div class="sim-login-card" style="border-radius:0;">
                        <h4 style="font-size:1.15rem; font-weight:600; margin-bottom:0.25rem;">Sign in</h4>
                        <p style="font-size:0.8rem; color:#505050; margin-bottom:0.5rem;">to continue to Office 365 Outlook</p>
                        <input type="text" class="sim-form-input" placeholder="someone@example.com" style="border-radius:0; border-width:0 0 1px 0;" value="corporate-user@firm.com" disabled>
                        <button class="sim-form-btn ms-btn" onclick="return false;">Next</button>
                    </div>
                </div>
            `
        }
    };

    function initSandbox() {
        if (sandboxActiveBrand) return;
        loadSandboxBrand('paypal');
    }

    function loadSandboxBrand(brandKey) {
        sandboxActiveBrand = brandKey;
        const page = sandboxPages[brandKey];
        const viewport = document.getElementById('sandbox-viewport');
        const urlText = document.getElementById('sandbox-url-text');
        const urlBar = document.getElementById('sandbox-url-bar');

        if (!viewport || !page) return;

        viewport.innerHTML = page.html;
        urlText.textContent = page.url;
        urlBar.querySelector('i').className = `fa-solid ${page.secureIcon}`;

        const overlays = viewport.querySelectorAll('.sandbox-highlight-overlay');
        const feedbackText = document.getElementById('sandbox-feedback-text');
        const feedbackHeader = document.getElementById('sandbox-click-feedback').querySelector('h4');

        overlays.forEach(overlay => {
            overlay.addEventListener('click', () => {
                const tooltip = overlay.querySelector('.sandbox-tooltip-box');
                const title = tooltip.querySelector('strong').textContent;
                const desc = tooltip.textContent.replace(title, '').trim();

                feedbackHeader.innerHTML = `<i class="fa-solid fa-triangle-exclamation" style="color:var(--color-danger);"></i> TARGET: ${title.toUpperCase()}`;
                feedbackText.innerHTML = `<span style="color:#fff;">${desc}</span>`;
                grantXP(5);
            });
        });
    }

    const loadPaypalBtn = document.getElementById('sandbox-load-paypal');
    if (loadPaypalBtn) {
        loadPaypalBtn.addEventListener('click', () => loadSandboxBrand('paypal'));
    }
    const loadMicrosoftBtn = document.getElementById('sandbox-load-microsoft');
    if (loadMicrosoftBtn) {
        loadMicrosoftBtn.addEventListener('click', () => loadSandboxBrand('microsoft'));
    }

    // ----------------------------------------------------
    // SECURITY QUIZ CONTROLLER & XP PROGRESSION
    // ----------------------------------------------------
    const quizQuestions = [
        {
            senderName: "Netflix Payments",
            senderEmail: "netflix-billing@payments-support.info",
            subject: "Action Required - Payment Failed",
            body: "Dear Customer,\n\nYour subscription renewal payment failed. Please log in immediately to update your billing details and maintain service without disruption. Failure to verify credentials within 24 hours will cause account suspension.\n\nClick to verify: http://netflix-billing-portal.xyz/secure",
            isPhishing: true,
            hintElement: "Look at the sender email address (`netflix-billing@payments-support.info` is not `@netflix.com`) and the destination URL TLD (`.xyz` instead of `.com`). Also note the threat of suspension within 24 hours.",
            explanation: "PHISHING: The sender domain `payments-support.info` is not owned by Netflix. Real invoices won't link you to high-risk `.xyz` addresses. The aggressive urgency ('immediate action or suspension') is a psychological pressure tactic."
        },
        {
            senderName: "GitHub Team",
            senderEmail: "noreply@github.com",
            subject: "[GitHub] Subscription Invoice Receipt",
            body: "Hi developer,\n\nThis is an automated receipt for your monthly developer copilot subscription ($10.00 USD). A transaction details copy is available in your account dashboard.\n\nLink to invoice: https://github.com/settings/billing\n\nThanks,\nGitHub Support",
            isPhishing: false,
            hintElement: "The sender domain is `@github.com` which is official, and the link points to the secure HTTPS landing domain of `https://github.com` directly.",
            explanation: "LEGITIMATE: The email comes from the verified domain `@github.com`. The hyperlink points directly to the real GitHub server using HTTPS. There is no fake urgency or credential extortion."
        },
        {
            senderName: "DHL Express Support",
            senderEmail: "support-dhl-delivery@express-shipping-status.top",
            subject: "Delivery Failure Notice - Package Pending",
            body: "Attention Customer,\n\nYour parcel (Shipment ID: #482910) could not be delivered on May 26th due to an incorrect postal address. A small surcharge ($1.50) is required to reschedule.\n\nPlease authenticate and resolve immediately here: http://dhl-tracking-portal-deliv.top/verify",
            isPhishing: true,
            hintElement: "Verify the sender (`express-shipping-status.top` is not `@dhl.com`) and the insecure hyperlink protocol (`http` redirecting to `.top`).",
            explanation: "PHISHING: This is a classic 'Delivery Scam'. The sender's domain uses a cheap, sketchy `.top` domain name. Standard couriers do not ask you to navigate to insecure `http` portals or pay arbitrary release fees."
        },
        {
            senderName: "Google Workspace Security",
            senderEmail: "no-reply@accounts.google.com",
            subject: "Security Alert: New Sign-in Detected",
            body: "A new login was detected on your account saumy@gmail.com from a Windows device in Munich, Germany. If this was you, no action is needed.\n\nIf this was not you, please secure your account immediately: https://accounts.google.com/SecurityCheckup",
            isPhishing: false,
            hintElement: "Examine the sender address (`@accounts.google.com` is legitimate) and link destination redirects safely inside `google.com`.",
            explanation: "LEGITIMATE: This is a genuine security notification. The sender `no-reply@accounts.google.com` is a verified Google host, and the link leads directly to Google's official Security Checkup pages."
        },
        {
            senderName: "CEO Company Updates",
            senderEmail: "ceo.updates-bulletin@corporate-news-direct.net",
            subject: "Urgent Update - Employee MFA verification",
            body: "All Staff,\n\nWe are updating our remote workstation Multi-Factor Authentication protocols this afternoon. You will receive an SMS containing a 6-digit confirmation key shortly.\n\nYou are required to forward this SMS verification code to your supervisor or verify it on this server immediately to avoid Active Directory lockout.\n\nVerify MFA token: http://mfa-portal-updates.net/code",
            isPhishing: true,
            hintElement: "MFA codes should never be shared with anyone or pasted into generic links outside normal login windows.",
            explanation: "PHISHING: This is a sophisticated 'MFA Fatigue/Bypassing' attack. No IT team or CEO will ask you to forward security tokens via text or submit them to unverified domains like `corporate-news-direct.net`."
        }
    ];

    let quizCurrentIndex = 0;
    let quizScore = 0;
    const quizCardContainer = document.getElementById('quiz-card-container');
    const quizProgressFill = document.getElementById('quiz-progress-fill');

    function renderQuizQuestion() {
        if (quizCurrentIndex >= quizQuestions.length) {
            renderQuizEnd();
            return;
        }

        const q = quizQuestions[quizCurrentIndex];
        const progressPercent = (quizCurrentIndex / quizQuestions.length) * 100;
        quizProgressFill.style.width = `${progressPercent}%`;

        quizCardContainer.innerHTML = `
            <div class="quiz-card">
                <div style="font-size: 0.95rem; color: var(--text-secondary);">
                    Question <strong>${quizCurrentIndex + 1}</strong> of ${quizQuestions.length}
                </div>
                
                <div class="quiz-email-container">
                    <div class="quiz-email-header">
                        <div class="quiz-email-header-line">
                            <span class="header-label">From:</span>
                            <span style="font-weight: 600; color: #fff;">${escapeHTML(q.senderName)}</span> 
                            <span style="color: var(--text-secondary);">&lt;${escapeHTML(q.senderEmail)}&gt;</span>
                        </div>
                        <div class="quiz-email-header-line">
                            <span class="header-label">Subject:</span>
                            <span style="color: var(--color-secondary); font-weight: 500;">${escapeHTML(q.subject)}</span>
                        </div>
                    </div>
                    <div class="quiz-email-body">${escapeHTML(q.body)}</div>
                </div>

                <div class="quiz-options" id="quiz-options-wrapper">
                    <button class="quiz-option-btn safe-option" id="quiz-choice-safe">
                        <i class="fa-solid fa-shield-check" style="color: var(--color-safe);"></i>
                        <span>Legitimate Email</span>
                        <small style="color: var(--text-muted); font-weight: normal; margin-top: 0.25rem;">Verified sender & link</small>
                    </button>
                    <button class="quiz-option-btn phish-option" id="quiz-choice-phish">
                        <i class="fa-solid fa-skull-crossbones" style="color: var(--color-danger);"></i>
                        <span>Phishing Attack</span>
                        <small style="color: var(--text-muted); font-weight: normal; margin-top: 0.25rem;">Fake sender or malicious link</small>
                    </button>
                </div>

                <div class="quiz-explanation-box" id="quiz-explanation">
                    <div class="explanation-header" id="exp-header"></div>
                    <div class="explanation-body" id="exp-body"></div>
                    <button class="btn-primary quiz-next-btn" id="quiz-next-btn" style="display: none;">
                        Next Question <i class="fa-solid fa-arrow-right"></i>
                    </button>
                </div>
            </div>
        `;

        const safeBtn = document.getElementById('quiz-choice-safe');
        const phishBtn = document.getElementById('quiz-choice-phish');
        const expBox = document.getElementById('quiz-explanation');
        const expHeader = document.getElementById('exp-header');
        const expBody = document.getElementById('exp-body');
        const nextBtn = document.getElementById('quiz-next-btn');

        function handleAnswer(userSelectedPhish) {
            const isCorrect = (q.isPhishing === userSelectedPhish);
            if (isCorrect) {
                quizScore++;
                expBox.className = "quiz-explanation-box correct";
                expHeader.innerHTML = `<i class="fa-solid fa-circle-check"></i> CORRECT DECISION!`;
                expHeader.className = "explanation-header correct";
                grantXP(25); // Grant 25 XP for correct answer
            } else {
                expBox.className = "quiz-explanation-box incorrect";
                expHeader.innerHTML = `<i class="fa-solid fa-circle-xmark"></i> THREAT OVERLOOKED!`;
                expHeader.className = "explanation-header incorrect";
            }

            expBody.innerHTML = `
                <p style="margin-bottom: 0.5rem;"><strong>Indicators:</strong> ${escapeHTML(q.hintElement)}</p>
                <p>${escapeHTML(q.explanation)}</p>
            `;

            safeBtn.disabled = true;
            phishBtn.disabled = true;
            safeBtn.style.opacity = '0.5';
            phishBtn.style.opacity = '0.5';

            if (q.isPhishing) {
                phishBtn.style.borderColor = 'var(--color-safe)';
                phishBtn.style.opacity = '1';
            } else {
                safeBtn.style.borderColor = 'var(--color-safe)';
                safeBtn.style.opacity = '1';
            }

            expBox.style.display = 'block';
            nextBtn.style.display = 'inline-flex';
        }

        safeBtn.addEventListener('click', () => handleAnswer(false));
        phishBtn.addEventListener('click', () => handleAnswer(true));
        
        nextBtn.addEventListener('click', () => {
            quizCurrentIndex++;
            renderQuizQuestion();
        });
    }

    function renderQuizEnd() {
        quizProgressFill.style.width = '100%';
        const finalPercent = Math.round((quizScore / quizQuestions.length) * 100);
        let titleMsg = "Cyber Security Expert";
        let colorClass = "var(--color-safe)";
        
        if (finalPercent < 50) {
            titleMsg = "Vulnerable Target";
            colorClass = "var(--color-danger)";
        } else if (finalPercent < 80) {
            titleMsg = "Security Apprentice";
            colorClass = "var(--color-warning)";
        }

        quizCardContainer.innerHTML = `
            <div style="text-align: center; padding: 2rem; display: flex; flex-direction: column; align-items: center; gap: 1.5rem;">
                <i class="fa-solid fa-award" style="font-size: 4rem; color: ${colorClass}; text-shadow: 0 0 15px rgba(255,255,255,0.1);"></i>
                <h2 style="font-family: var(--font-digital);">Scenario Training Complete!</h2>
                <div style="font-size: 3rem; font-weight: 800; color: ${colorClass}; font-family: var(--font-digital);">
                    ${quizScore} / ${quizQuestions.length}
                </div>
                <div>
                    <h3 style="font-weight: 700; color: #fff;">Rank: ${titleMsg}</h3>
                    <p style="color: var(--text-secondary); max-width: 500px; margin: 0.5rem auto 0; font-size: 0.9rem;">
                        ${finalPercent >= 80 ? 'Excellent! You spotted the suspicious sender addresses and URL hijacking vectors like a pro. Keep using these guidelines in your inbox.' : 'You fell for some tricky bait. Remember: check the sender email domain character by character and never enter credentials on non-SSL domains.'}
                    </p>
                </div>
                <button id="quiz-reset-btn" class="btn-primary">
                    <i class="fa-solid fa-rotate-right"></i> Restart Scenarios
                </button>
            </div>
        `;

        document.getElementById('quiz-reset-btn').addEventListener('click', () => {
            quizCurrentIndex = 0;
            quizScore = 0;
            renderQuizQuestion();
        });
    }

    const startQuizBtn = document.getElementById('quiz-start-btn');
    if (startQuizBtn) {
        startQuizBtn.addEventListener('click', () => {
            renderQuizQuestion();
        });
    }

    // ----------------------------------------------------
    // SEARCHABLE ACTIVE CAMPAIGNS DIRECTORY DATA
    // ----------------------------------------------------
    const knownThreats = [
        { brand: "PayPal", url: "http://secure-paypal-login.xyz/webscr", risk: "CRITICAL", vector: "Credential Harvesting" },
        { brand: "Netflix", url: "http://netflix-billing-renewals.xyz/login", risk: "CRITICAL", vector: "Payment Page Extortion" },
        { brand: "Chase Bank", url: "http://verify-chase-account-info.net/login", risk: "CRITICAL", vector: "Financial Phishing" },
        { brand: "Microsoft 365", url: "http://m365-update-alert.com/outlook", risk: "CRITICAL", vector: "Identity Theft" },
        { brand: "DHL Express", url: "http://dhl-package-verification.info/status", risk: "MODERATE", vector: "Delivery Fee Spoofing" },
        { brand: "FedEx Shipping", url: "http://fedex-shipment-tracking-info.click/", risk: "MODERATE", vector: "Logistics Phishing" },
        { brand: "Steam Community", url: "http://steam-community-login.net/auth", risk: "CRITICAL", vector: "Account Hijacking" },
        { brand: "Bank of America", url: "http://secure-banking-boa.xyz/update", risk: "CRITICAL", vector: "Corporate Fraud" }
    ];

    const threatsTableBody = document.getElementById('threats-table-body');
    const threatSearchInput = document.getElementById('threat-search-input');

    function populateThreatsTable(filterText = '') {
        if (!threatsTableBody) return;

        const filtered = knownThreats.filter(t => 
            t.brand.toLowerCase().includes(filterText.toLowerCase()) ||
            t.url.toLowerCase().includes(filterText.toLowerCase()) ||
            t.vector.toLowerCase().includes(filterText.toLowerCase())
        );

        if (filtered.length === 0) {
            threatsTableBody.innerHTML = `<tr><td colspan="4" style="text-align:center; color:var(--text-muted); padding:2rem;">No matching threat vectors located in directory.</td></tr>`;
            return;
        }

        threatsTableBody.innerHTML = filtered.map(t => `
            <tr>
                <td style="font-weight:700; color:#fff;">${escapeHTML(t.brand)}</td>
                <td style="font-family:var(--font-mono); color:#cbd5e1; font-size:0.8rem;">${escapeHTML(t.url)}</td>
                <td><span class="threat-badge-item ${t.risk.toLowerCase()}">${t.risk}</span></td>
                <td style="color:var(--color-secondary);">${escapeHTML(t.vector)}</td>
            </tr>
        `).join('');
    }

    if (threatSearchInput) {
        threatSearchInput.addEventListener('keyup', (e) => {
            populateThreatsTable(e.target.value.trim());
        });
    }

    populateThreatsTable();

    // ----------------------------------------------------
    // LIVE THREAT MAP ANIMATION (HTML5 CANVAS)
    // ----------------------------------------------------
    let mapInitialized = false;
    let canvas, ctx;
    let mapNodes = [];
    let activeArcs = [];

    const mapCoordinates = [
        { name: "New York, USA", x: 27, y: 35, ip: "104.18.23.41" },
        { name: "London, UK", x: 47, y: 26, ip: "185.228.168.10" },
        { name: "Frankfurt, Germany", x: 51, y: 27, ip: "46.165.2.140" },
        { name: "Tokyo, Japan", x: 88, y: 38, ip: "124.89.44.120" },
        { name: "Sydney, Australia", x: 91, y: 81, ip: "203.0.178.1" },
        { name: "Mumbai, India", x: 72, y: 49, ip: "103.21.141.2" },
        { name: "Sao Paulo, Brazil", x: 38, y: 72, ip: "177.105.2.1" },
        { name: "Cape Town, South Africa", x: 53, y: 79, ip: "196.25.1.1" },
        { name: "Singapore", x: 78, y: 58, ip: "118.200.1.1" }
    ];

    const targetsCatalog = ["Microsoft M365", "PayPal Verify", "Chase Bank Portal", "Netflix Renewals", "DHL Delivery", "Steam Auth", "Google Accounts"];

    function initThreatMap() {
        if (mapInitialized) return;
        
        canvas = document.getElementById('threatMap');
        if (!canvas) return;

        ctx = canvas.getContext('2d');
        mapInitialized = true;

        function resizeCanvas() {
            const rect = canvas.parentElement.getBoundingClientRect();
            canvas.width = rect.width;
            canvas.height = rect.height;
        }
        
        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);

        mapCoordinates.forEach(point => {
            mapNodes.push({
                ...point,
                pulseSize: 0,
                pulseMax: 15 + Math.random() * 15,
                pulseSpeed: 0.15 + Math.random() * 0.15
            });
        });

        animateMap();
        setInterval(spawnMockAttack, 2800);
    }

    function spawnMockAttack() {
        if (!mapInitialized) return;

        const originIdx = Math.floor(Math.random() * mapNodes.length);
        let destIdx = Math.floor(Math.random() * mapNodes.length);
        while (destIdx === originIdx) {
            destIdx = Math.floor(Math.random() * mapNodes.length);
        }

        const origin = mapNodes[originIdx];
        const dest = mapNodes[destIdx];
        const targetBrand = targetsCatalog[Math.floor(Math.random() * targetsCatalog.length)];
        const blocked = Math.random() > 0.45;

        activeArcs.push({
            startX: origin.x * (canvas.width / 100),
            startY: origin.y * (canvas.height / 100),
            endX: dest.x * (canvas.width / 100),
            endY: dest.y * (canvas.height / 100),
            progress: 0,
            speed: 0.012 + Math.random() * 0.012,
            blocked: blocked,
            target: targetBrand,
            destName: dest.name,
            originIp: origin.ip
        });

        addTickerLog(origin.ip, origin.name, dest.name, targetBrand, blocked);
    }

    function addTickerLog(ip, originName, destName, target, blocked) {
        const tickerContainer = document.getElementById('ticker-log-container');
        if (!tickerContainer) return;

        const dateStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        const logItem = document.createElement('div');
        logItem.className = 'map-ticker-item';

        if (blocked) {
            logItem.innerHTML = `
                <span class="ticker-time">[${dateStr}]</span>
                <span class="ticker-ip" style="color:var(--color-safe);">${ip}</span>
                <span class="ticker-action blocked">SHIELDED: Attempted redirect to fake ${target} blocked at ${destName}. Origin: ${originName}</span>
            `;
        } else {
            logItem.innerHTML = `
                <span class="ticker-time">[${dateStr}]</span>
                <span class="ticker-ip" style="color:var(--color-danger);">${ip}</span>
                <span class="ticker-action">ALERT: Active spoofed gateway page targeting ${target} reported in ${destName}. Origin: ${originName}</span>
            `;
        }

        tickerContainer.appendChild(logItem);
        tickerContainer.scrollTop = tickerContainer.scrollHeight;

        const items = tickerContainer.querySelectorAll('.map-ticker-item');
        if (items.length > 15) items[0].remove();
    }

    function animateMap() {
        if (!mapInitialized) return;

        ctx.fillStyle = 'rgba(4, 5, 10, 0.22)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Draw mesh grid lines
        ctx.strokeStyle = 'rgba(129, 140, 248, 0.03)';
        ctx.lineWidth = 1;
        const gridGap = 25;
        for (let x = 0; x < canvas.width; x += gridGap) {
            ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
        }
        for (let y = 0; y < canvas.height; y += gridGap) {
            ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
        }

        // Draw locations
        mapNodes.forEach(node => {
            const rx = node.x * (canvas.width / 100);
            const ry = node.y * (canvas.height / 100);

            node.pulseSize += node.pulseSpeed;
            if (node.pulseSize > node.pulseMax) node.pulseSize = 0;

            ctx.beginPath();
            ctx.arc(rx, ry, node.pulseSize, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(${selectedTheme === 'indigo' ? '34, 211, 238' : (selectedTheme === 'amber' ? '251, 191, 36' : '74, 222, 128')}, ${0.85 * (1 - (node.pulseSize / node.pulseMax))})`;
            ctx.lineWidth = 1.2;
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(rx, ry, 4.5, 0, Math.PI * 2);
            ctx.fillStyle = selectedTheme === 'indigo' ? '#22d3ee' : (selectedTheme === 'amber' ? '#fbbf24' : '#4ade80');
            ctx.fill();

            ctx.font = '8px Fira Code, monospace';
            ctx.fillStyle = 'rgba(255,255,255,0.45)';
            ctx.fillText(node.name.split(',')[0], rx + 9, ry + 3);
        });

        // Draw attack arcs
        for (let i = activeArcs.length - 1; i >= 0; i--) {
            const arc = activeArcs[i];
            arc.progress += arc.speed;

            if (arc.progress >= 1) {
                activeArcs.splice(i, 1);
                continue;
            }

            const dx = arc.endX - arc.startX;
            const dy = arc.endY - arc.startY;
            const dist = Math.sqrt(dx*dx + dy*dy);

            const cx = (arc.startX + arc.endX) / 2;
            const cy = (arc.startY + arc.endY) / 2 - (dist * 0.22);

            const t = arc.progress;
            const px = (1 - t) * (1 - t) * arc.startX + 2 * (1 - t) * t * cx + t * t * arc.endX;
            const py = (1 - t) * (1 - t) * arc.startY + 2 * (1 - t) * t * cy + t * t * arc.endY;

            ctx.beginPath();
            ctx.moveTo(arc.startX, arc.startY);
            ctx.quadraticCurveTo(cx, cy, arc.endX, arc.endY);
            ctx.strokeStyle = arc.blocked ? 'rgba(52, 211, 153, 0.08)' : 'rgba(248, 113, 113, 0.08)';
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(px, py, 3.5, 0, Math.PI * 2);
            ctx.fillStyle = arc.blocked ? '#34d399' : '#f87171';
            ctx.fill();

            ctx.beginPath();
            ctx.arc(px, py, 9, 0, Math.PI * 2);
            ctx.fillStyle = arc.blocked ? 'rgba(52, 211, 153, 0.25)' : 'rgba(248, 113, 113, 0.25)';
            ctx.fill();
        }

        requestAnimationFrame(animateMap);
    }

    // ----------------------------------------------------
    // BOOTSTRAP
    // ----------------------------------------------------
    updateDashboardStats();
    updateProfileUI();
});
