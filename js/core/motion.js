(function (global) {
    'use strict';

    const App = (global.BridgeApp = global.BridgeApp || {});
    const reducedQuery = global.matchMedia ? global.matchMedia('(prefers-reduced-motion: reduce)') : null;
    const isReduced = () => Boolean(reducedQuery && reducedQuery.matches);

    const MAX_STAGGER = 18;
    const REVEAL_SELECTORS = [
        '[data-reveal]',
        '.hs2-section',
        '.hs2-cat-card',
        '.hs2-bento .hs2-card',
        '.hs2-tool-tile',
        '.hs2-coty-card',
        '.hs2-pal-card',
        '.hs2-guide-grid',
        '.hs2-footer',
        '.fh-card',
        '.fh-hero-head',
        '.fh-toolbar',
        '.fs-hero-head',
        '.fs-live-card',
        '.fs-controls',
        '.fs-grid-head',
        '.bottom-pager',
        '.fd-other-families',
        '.conv-card',
        '.gr-preset-card',
        '.gr-guide-mini-card',
        '.gr-guide-hero-card',
        '.ut-demo-card',
        '.cd-sec',
        '.ral-section',
        '.ral-family-section',
        '.ral-detail-col',
        '.ral-similar-section',
        '.ral-cmyk-card',
        '.ral-match-row',
        '.ptd-section',
        '.ptd-ral-card',
        '.ptd-nearby-card',
        '.xt-hero-row',
        '.xt-card',
        '.cw-swatch-card',
        '.sa-quiz-card',
        '.sa-swatch',
        '.sa-season-btn',
        '.cs-step-tile',
        '.cs-cvd-box',
        '.cn-hero-swatch',
        '.cn-reg-card',
        '.pc-matrix-wrap',
        '.ts2-scale-section',
        '.ts2-bottom-col',
        '.mg2-css-accordion',
        '.cf2-pipeline-section',
        '.cf2-snippet-section',
        '.cf2-footer-note',
        '.lumi-footer-col'
    ].join(',');

    const SCALE_REVEAL_MATCH = '.hs2-bento .hs2-card, .gr-guide-hero-card, .ut-demo-card, .ptd-nearby-card, .ral-cmyk-card, .fs-live-card, .cn-hero-swatch';

    const GROUP_PARENTS = [
        '.hs2-catalog-grid',
        '.hs2-bento',
        '.hs2-tools-grid',
        '.hs2-coty-strip',
        '.hs2-pal-grid',
        '.fh-grid',
        '.converter-cards-grid',
        '.gr-presets-grid',
        '.gr-guide-cards-grid',
        '.ptd-nearby-grid',
        '.ptd-values-list',
        '.ptd-wcag-list',
        '.ral-matches-list',
        '.ral-contrast-pair',
        '.ral-similar-section .ral-grid-6',
        '.at-quick-shelf',
        '.at-tools-grid',
        '.ts2-scale-row',
        '.ts2-roles-list',
        '.mg2-presets-grid',
        '.cf2-pipeline-grid',
        '.cw-swatches-grid',
        '.sa-palette-grid',
        '.sa-seasons-strip',
        '.cs-strip-row',
        '.cn-registries-grid',
        '.lumi-footer-cols'
    ];

    let observer = null;
    let mutObserver = null;
    let scanTimer = null;
    const observedSet = new WeakSet();

    function markReady() {
        document.documentElement.classList.add('motion-ready');
    }

    function getObserver() {
        if (observer || !('IntersectionObserver' in global)) return observer;
        observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                const el = entry.target;
                el.classList.add('lm-visible');
                observer.unobserve(el);
            });
        }, {
            threshold: 0.06,
            rootMargin: '0px 0px -28px 0px'
        });
        return observer;
    }

    function assignStaggerIndexes(root) {
        GROUP_PARENTS.forEach((sel) => {
            const groups = root.querySelectorAll ? root.querySelectorAll(sel) : [];
            groups.forEach((group) => {
                const kids = Array.from(group.children);
                kids.forEach((kid, idx) => {
                    if (!kid.style.getPropertyValue('--i')) {
                        kid.style.setProperty('--i', String(Math.min(idx, MAX_STAGGER)));
                    }
                });
            });
        });

        const explicitGroups = root.querySelectorAll ? root.querySelectorAll('[data-reveal-group]') : [];
        explicitGroups.forEach((group) => {
            const kids = Array.from(group.children);
            kids.forEach((kid, idx) => {
                kid.style.setProperty('--i', String(Math.min(idx, MAX_STAGGER)));
            });
        });
    }

    function isInOrAboveViewport(el) {
        const rect = el.getBoundingClientRect();
        const vh = global.innerHeight || document.documentElement.clientHeight || 800;
        // Show immediately if already above the fold or near the top of the viewport
        return rect.top < vh * 0.96;
    }

    function prepareFanLeaves(root) {
        const leaves = root.querySelectorAll ? root.querySelectorAll('.rc-fan .rc-leaf') : [];
        leaves.forEach((leaf, idx) => {
            if (!leaf.style.getPropertyValue('--leaf-i')) {
                leaf.style.setProperty('--leaf-i', String(idx));
            }
        });
    }

    function observe(root) {
        const scope = root && root.querySelectorAll ? root : document;
        prepareFanLeaves(scope);

        if (isReduced() || !('IntersectionObserver' in global)) {
            scope.querySelectorAll('.lm-reveal').forEach((el) => el.classList.add('lm-visible'));
            return;
        }

        assignStaggerIndexes(scope);
        const io = getObserver();
        const nodes = scope.querySelectorAll(REVEAL_SELECTORS);

        nodes.forEach((el) => {
            if (observedSet.has(el)) return;
            // Avoid hiding a parent section while its child cards stagger independently
            if (el.classList.contains('hs2-section') && el.querySelector('.hs2-catalog-grid, .hs2-bento, .hs2-tools-grid, .hs2-pal-grid, .hs2-coty-strip')) {
                observedSet.add(el);
                return;
            }
            // Skip hidden or zero-height elements
            if (el.classList.contains('hidden')) return;

            observedSet.add(el);

            if (isInOrAboveViewport(el)) {
                el.classList.add(el.matches(SCALE_REVEAL_MATCH) ? 'lm-enter-scale' : 'lm-enter-up');
                el.classList.add('lm-visible');
                return;
            }

            el.classList.add('lm-reveal');
            if (el.matches(SCALE_REVEAL_MATCH)) el.classList.add('lm-reveal-scale');
            io.observe(el);
        });
    }

    /** Trigger staggered wave animation for card grids immediately (no 1-frame flash) */
    function triggerWave(container, childSelector, maxItems, className) {
        if (!container || isReduced()) return;
        const cls = className || 'lm-chip-wave';
        const cap = maxItems || 56;
        const items = childSelector
            ? Array.from(container.querySelectorAll(childSelector))
            : Array.from(container.children);

        // Estimate column count so chips cascade smoothly diagonally across rows
        const colCount = items.length >= 28 ? 14 : (items.length >= 16 ? 8 : Math.max(1, items.length));

        items.forEach((el, idx) => {
            observedSet.add(el);
            el.classList.remove(cls, 'lm-reveal', 'lm-reveal-scale');
            el.classList.add('lm-visible');
            if (idx >= cap) {
                el.style.removeProperty('--i');
                return;
            }
            const row = Math.floor(idx / colCount);
            const col = idx % colCount;
            const waveStep = Math.min(row * 2 + col, 22);
            el.style.setProperty('--i', String(waveStep));
            el.classList.add(cls);
        });
    }

    /** Quick pulse animation for count badges or icons */
    function pulse(el) {
        if (!el || isReduced()) return;
        el.classList.remove('lm-pulse');
        void el.offsetWidth;
        el.classList.add('lm-pulse');
    }

    /** Single full rotation animation for Random/Shuffle buttons */
    function spinOnce(el) {
        if (!el || isReduced()) return;
        el.classList.remove('lm-spin-once');
        void el.offsetWidth;
        el.classList.add('lm-spin-once');
    }

    /** Smooth count-up animation for hero stats (runs once) */
    function animateCounter(el, durationMs) {
        if (!el || isReduced() || el.dataset.counted === '1') return;
        const raw = String(el.textContent || '').trim();
        const match = raw.match(/^([\d.,]+)(.*)$/);
        if (!match) return;
        const numPart = match[1];
        const suffix = match[2] || '';
        const isCommaDecimal = /^\d+,\d+$/.test(numPart);
        const isViThousands = /^\d{1,3}(\.\d{3})+$/.test(numPart);

        let target = 0;
        let decimals = 0;
        if (isCommaDecimal) {
            decimals = numPart.split(',')[1].length;
            target = parseFloat(numPart.replace(',', '.'));
        } else if (isViThousands) {
            target = parseInt(numPart.replace(/\./g, ''), 10);
        } else {
            target = parseFloat(numPart.replace(/,/g, ''));
        }
        if (!isFinite(target) || target <= 0) return;

        el.dataset.counted = '1';
        const dur = durationMs || 520;
        const start = performance.now();

        function format(val) {
            if (isCommaDecimal) return val.toFixed(decimals).replace('.', ',') + suffix;
            if (isViThousands) return Math.round(val).toLocaleString('vi-VN') + suffix;
            return Math.round(val) + suffix;
        }

        function tick(now) {
            const p = Math.min(1, (now - start) / dur);
            const eased = 1 - Math.pow(1 - p, 3);
            el.textContent = p >= 1 ? raw : format(target * eased);
            if (p < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
    }

    function runHeroCounters(root) {
        const scope = root && root.querySelectorAll ? root : document;
        scope.querySelectorAll('.hs2-stats-bar strong').forEach((el) => animateCounter(el, 560));
    }

    /** Đóng modal có exit animation ngắn rồi gỡ .open */
    function closeModalAnimated(el) {
        if (!el || !el.classList.contains('open')) return;
        if (isReduced()) {
            el.classList.remove('open', 'is-closing');
            return;
        }
        if (el.classList.contains('is-closing')) return;
        el.classList.add('is-closing');
        el.classList.remove('open');
        setTimeout(() => {
            el.classList.remove('is-closing');
        }, 160);
    }

    /** Theo dõi header scroll để thêm shadow nhẹ */
    function bindHeaderScroll() {
        const header = document.querySelector('header.top-bar');
        if (!header) return;
        let ticking = false;
        const update = () => {
            header.classList.toggle('is-scrolled', (global.scrollY || 0) > 12);
            ticking = false;
        };
        global.addEventListener('scroll', () => {
            if (!ticking) {
                ticking = true;
                requestAnimationFrame(update);
            }
        }, { passive: true });
        update();
    }

    /** Tự động observe các node mới khi innerHTML re-render (debounced) */
    function bindMutationObserver() {
        if (mutObserver || !('MutationObserver' in global) || !document.body) return;
        mutObserver = new MutationObserver(() => {
            clearTimeout(scanTimer);
            scanTimer = setTimeout(() => {
                observe(document);
            }, 60);
        });
        mutObserver.observe(document.body, {
            childList: true,
            subtree: true
        });
    }

    /** Fallback an toàn: đảm bảo không bao giờ kẹt phần tử trong viewport ở opacity:0 */
    function revealVisibleFallbacks() {
        document.querySelectorAll('.lm-reveal:not(.lm-visible)').forEach((el) => {
            const rect = el.getBoundingClientRect();
            const vh = global.innerHeight || 800;
            if (rect.top < vh * 1.08 && rect.bottom > -120) {
                el.classList.add('lm-visible');
                if (observer) observer.unobserve(el);
            }
        });
    }

    function bindSafetyReveal() {
        let timer = null;
        global.addEventListener('scroll', () => {
            clearTimeout(timer);
            timer = setTimeout(revealVisibleFallbacks, 100);
        }, { passive: true });
        global.addEventListener('resize', () => {
            clearTimeout(timer);
            timer = setTimeout(revealVisibleFallbacks, 120);
        }, { passive: true });
        setTimeout(revealVisibleFallbacks, 700);
    }

    function init() {
        markReady();
        bindHeaderScroll();
        observe(document);
        runHeroCounters(document);
        bindMutationObserver();
        bindSafetyReveal();
    }

    // Chạy ngay phần markReady để không bị FOUC
    markReady();

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        setTimeout(init, 0);
    }

    App.Motion = {
        isReduced,
        observe,
        triggerWave,
        pulse,
        spinOnce,
        animateCounter,
        runHeroCounters,
        closeModalAnimated
    };
})(window);
