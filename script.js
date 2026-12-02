(function () {
    const root = () => document.getElementById('acdc-root') || document;
    const scroller = () => document.getElementById('acdc-root') || window;

    const scrollYOf = () => {
        const el = document.getElementById('acdc-root');
        if (el) {
            return el.scrollTop;
        }
        return window.scrollY || window.pageYOffset || 0;
    };

    const scrollToPos = (top) => {
        const el = document.getElementById('acdc-root');
        if (el) {
            el.scrollTo(0, top);
            return;
        }
        window.scrollTo(0, top);
    };

    if (window.__acdcHeroTimer) {
        window.clearInterval(window.__acdcHeroTimer);
        window.__acdcHeroTimer = null;
    }

    const init = () => {
        const scope = root();
        const navbar = scope.querySelector('.navbar');
        const toggle = scope.querySelector('.nav-toggle');
        const menu = scope.querySelector('#nav-menu');

        if (toggle && navbar && menu) {
            const mobileNav = window.matchMedia('(max-width: 980px)');
            let closeButton = navbar.querySelector('.nav-close');
            if (!closeButton) {
                closeButton = document.createElement('button');
                closeButton.type = 'button';
                closeButton.className = 'nav-close';
                closeButton.setAttribute('aria-label', 'Close menu');
                closeButton.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
                const navEnd = navbar.querySelector('.nav-end');
                if (navEnd) {
                    navEnd.appendChild(closeButton);
                }
            }

            let menuScrollY = 0;

            const menuIsOpen = () => navbar.classList.contains('open');

            const withInstantScroll = (run) => {
                const html = document.documentElement;
                const previous = html.style.scrollBehavior;
                html.style.scrollBehavior = 'auto';
                run();
                html.style.scrollBehavior = previous;
            };

            const unlockPageScroll = () => {
                document.body.classList.remove('nav-open');
                document.body.style.removeProperty('top');
                document.body.style.removeProperty('position');
                document.body.style.removeProperty('width');
                document.body.style.removeProperty('left');
                document.body.style.removeProperty('right');
                withInstantScroll(() => {
                    scrollToPos(menuScrollY);
                });
            };

            const setMenu = (open) => {
                if (open === menuIsOpen()) {
                    return;
                }
                if (open) {
                    menuScrollY = scrollYOf();
                    document.body.style.top = `-${menuScrollY}px`;
                    document.body.classList.add('nav-open');
                    navbar.classList.add('open');
                    toggle.setAttribute('aria-expanded', 'true');
                    closeButton.focus();
                    return;
                }
                navbar.classList.remove('open');
                toggle.setAttribute('aria-expanded', 'false');
                unlockPageScroll();
            };

            toggle.addEventListener('click', () => {
                if (!mobileNav.matches) {
                    return;
                }
                if (menuIsOpen()) {
                    history.back();
                    return;
                }
                history.scrollRestoration = 'manual';
                history.pushState({ navMenu: true }, '');
                setMenu(true);
            });

            closeButton.addEventListener('click', () => {
                if (history.state && history.state.navMenu) {
                    history.back();
                    return;
                }
                setMenu(false);
            });

            window.addEventListener('popstate', () => {
                setMenu(mobileNav.matches && !!(history.state && history.state.navMenu));
            });

            const normalizePath = (path) => {
                if (!path || path === '/') {
                    return '/';
                }
                return path.replace(/\/+$/, '') || '/';
            };

            const clearMenuHistory = () => {
                if (history.state && history.state.navMenu) {
                    history.replaceState(null, '', `${location.pathname}${location.search}${location.hash}`);
                }
                history.scrollRestoration = 'auto';
            };

            const stickyNavHeight = () => {
                if (navbar.classList.contains('open')) {
                    return 72;
                }
                return Math.max(navbar.offsetHeight || 0, 64);
            };

            const scrollToTarget = (target) => {
                if (!target) {
                    return;
                }
                withInstantScroll(() => {
                    const host = document.getElementById('acdc-root');
                    const current = host ? host.scrollTop : (window.scrollY || 0);
                    const top = Math.max(
                        target.getBoundingClientRect().top + current - stickyNavHeight() - 16,
                        0
                    );
                    scrollToPos(top);
                });
            };

            const jumpToSection = (target) => {
                setMenu(false);
                void navbar.offsetHeight;
                scrollToTarget(target);
                window.requestAnimationFrame(() => {
                    scrollToTarget(target);
                    window.setTimeout(() => {
                        const top = target.getBoundingClientRect().top;
                        if (top < 40 || top > 160) {
                            scrollToTarget(target);
                        }
                    }, 80);
                });
            };

            menu.querySelectorAll('a').forEach((link) => {
                link.addEventListener('click', (event) => {
                    if (!menuIsOpen()) {
                        return;
                    }
                    const href = link.href;
                    const url = new URL(href, window.location.href);
                    const currentPath = window.__acdcPath || window.location.pathname;
                    const samePage = normalizePath(url.pathname) === normalizePath(currentPath);
                    const target = samePage && url.hash ? scope.querySelector(url.hash) : null;
                    event.preventDefault();
                    if (target) {
                        clearMenuHistory();
                        history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
                        jumpToSection(target);
                        return;
                    }
                    clearMenuHistory();
                    setMenu(false);
                    if (typeof window.__acdcShowPath === 'function') {
                        const next = normalizePath(url.pathname).endsWith('/') || url.pathname === '/'
                            ? (url.pathname === '/' ? '/' : url.pathname.replace(/\/?$/, '/'))
                            : `${url.pathname}/`;
                        const pretty = url.pathname + url.search + url.hash;
                        if (location.pathname + location.search + location.hash !== pretty) {
                            history.pushState(null, '', pretty);
                        }
                        window.__acdcShowPath(next === '//' ? '/' : next, url.hash || '');
                        return;
                    }
                    window.location.assign(href);
                });
            });

            mobileNav.addEventListener('change', (event) => {
                if (!event.matches && menuIsOpen()) {
                    if (history.state && history.state.navMenu) {
                        history.back();
                    } else {
                        setMenu(false);
                    }
                }
            });
        }

        scope.querySelectorAll('.nav-item').forEach((item) => {
            let closeTimer;
            const open = () => {
                clearTimeout(closeTimer);
                scope.querySelectorAll('.nav-item.is-open').forEach((other) => {
                    if (other !== item) {
                        other.classList.remove('is-open');
                    }
                });
                item.classList.add('is-open');
            };
            const closeSoon = () => {
                clearTimeout(closeTimer);
                closeTimer = setTimeout(() => item.classList.remove('is-open'), 320);
            };
            item.addEventListener('mouseenter', open);
            item.addEventListener('mouseleave', closeSoon);
            item.addEventListener('focusin', open);
            item.addEventListener('focusout', (event) => {
                if (!item.contains(event.relatedTarget)) {
                    closeSoon();
                }
            });
        });

        const scrollToHash = (target, smooth = false) => {
            if (!target) {
                return;
            }
            const html = document.documentElement;
            const previous = html.style.scrollBehavior;
            html.style.scrollBehavior = smooth ? 'smooth' : 'auto';
            const nav = scope.querySelector('.navbar');
            const navHeight = nav && !nav.classList.contains('open')
                ? Math.max(nav.offsetHeight || 0, 64)
                : 72;
            const host = document.getElementById('acdc-root');
            const current = host ? host.scrollTop : (window.scrollY || 0);
            const top = Math.max(
                target.getBoundingClientRect().top + current - navHeight - 16,
                0
            );
            scrollToPos(top);
            html.style.scrollBehavior = previous;
        };

        scope.querySelectorAll('a[href^="#"]').forEach((anchor) => {
            anchor.addEventListener('click', (event) => {
                const hash = anchor.getAttribute('href');
                if (!hash || hash === '#') {
                    return;
                }
                const target = scope.querySelector(hash);
                if (!target) {
                    return;
                }
                event.preventDefault();
                scrollToHash(target, true);
                if (history.pushState) {
                    history.pushState(null, '', hash);
                }
            });
        });

        if (location.hash) {
            const goToHash = () => {
                const initialTarget = scope.querySelector(location.hash);
                if (initialTarget) {
                    scrollToHash(initialTarget, false);
                }
            };
            requestAnimationFrame(goToHash);
            window.setTimeout(goToHash, 120);
            window.setTimeout(goToHash, 400);
        }

        scope.querySelectorAll('.faq-question').forEach((question) => {
            question.addEventListener('click', () => {
                const item = question.parentElement;
                const isActive = item.classList.contains('active');
                scope.querySelectorAll('.faq-item').forEach((otherItem) => {
                    otherItem.classList.remove('active');
                    const otherButton = otherItem.querySelector('.faq-question');
                    if (otherButton) {
                        otherButton.setAttribute('aria-expanded', 'false');
                    }
                });
                if (!isActive) {
                    item.classList.add('active');
                    question.setAttribute('aria-expanded', 'true');
                }
            });
        });

        const rotator = scope.querySelector('.hero-rotate');
        if (rotator && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            const phrases = [...rotator.querySelectorAll('span')];
            if (phrases.length > 1) {
                let index = Math.max(0, phrases.findIndex((phrase) => phrase.classList.contains('is-active')));
                window.__acdcHeroTimer = window.setInterval(() => {
                    phrases[index].classList.remove('is-active');
                    phrases[index].setAttribute('aria-hidden', 'true');
                    index = (index + 1) % phrases.length;
                    phrases[index].classList.add('is-active');
                    phrases[index].removeAttribute('aria-hidden');
                }, 3200);
            }
        }

        const quotePhone = '918608008800';
        const quoteText = encodeURIComponent('Hello, I would like a quotation from ACDC Electric.');
        const quoteUrl = `https://wa.me/${quotePhone}?text=${quoteText}`;

        scope.querySelectorAll('a.js-quote').forEach((link) => {
            link.href = quoteUrl;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
        });

        const yearSpan = scope.querySelector('#current-year');
        if (yearSpan) {
            yearSpan.textContent = new Date().getFullYear();
        }
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init, { once: true });
    } else {
        init();
    }
})();
