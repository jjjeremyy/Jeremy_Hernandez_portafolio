/* ==========================================================================
   MI TRAYECTORIA (Línea temporal minimalista con filtro por categoría)
   ========================================================================== */

function initTrayectoriaTimeline() {
    const tabsContainer = document.querySelector(".trayectoria-tabs");
    const glider = document.querySelector(".trayectoria-tab-glider");
    const tabs = Array.from(document.querySelectorAll(".trayectoria-tab"));
    const items = Array.from(document.querySelectorAll("#trayectoriaTimeline .timeline-item"));

    if (!tabs.length || !items.length) return;

    function moveGlider(activeTab) {
        if (!glider || !activeTab) return;
        glider.style.width = `${activeTab.offsetWidth}px`;
        glider.style.transform = `translateX(${activeTab.offsetLeft}px)`;
    }

    function applyFilter(filter) {
        let visibleIndex = 0;

        items.forEach(item => {
            const matches = filter === "all" || item.dataset.category === filter;
            item.classList.toggle("is-hidden", !matches);
            item.classList.remove("is-left", "is-right");

            if (matches) {
                item.classList.add(visibleIndex % 2 === 0 ? "is-left" : "is-right");
                item.style.animationDelay = `${visibleIndex * 70}ms`;
                visibleIndex += 1;
            }
        });
    }

    tabs.forEach(tab => {
        tab.addEventListener("click", () => {
            const filter = tab.dataset.filter || "all";

            tabs.forEach(t => {
                const isActive = t === tab;
                t.classList.toggle("is-active", isActive);
                t.setAttribute("aria-selected", String(isActive));
            });

            moveGlider(tab);
            applyFilter(filter);
        });
    });

    const initialTab = tabs.find(t => t.classList.contains("is-active")) || tabs[0];
    applyFilter(initialTab.dataset.filter || "all");
    moveGlider(initialTab);

    window.addEventListener("resize", () => {
        const currentTab = tabs.find(t => t.classList.contains("is-active")) || tabs[0];
        moveGlider(currentTab);
    });

    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => {
            const currentTab = tabs.find(t => t.classList.contains("is-active")) || tabs[0];
            moveGlider(currentTab);
        });
    }
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initTrayectoriaTimeline);
} else {
    initTrayectoriaTimeline();
}

/* ==========================================================================
   CARRUSEL DE PROYECTOS CONECTADO A LA API DE GITHUB
   ========================================================================== */

    const GITHUB_USERNAME = "jjjeremyy";
    const GITHUB_API_URL = `https://api.github.com/users/${GITHUB_USERNAME}/repos?sort=pushed&per_page=30`;
    const GITHUB_CACHE_KEY = `github_repos_${GITHUB_USERNAME}_v1`;
    const GITHUB_CACHE_TTL = 10 * 60 * 1000; // 10 minutos
    const MAX_GITHUB_PROJECTS = 8;

    const CARD_PALETTES = [
        "#E9D8C7", // Arena cálida
        "#D7E3D7", // Menta suave
        "#CFE0DF", // Salvia azulada
        "#D8DFD1", // Oliva claro
        "#F0E7C5"  // Crema mantequilla
    ];

    const FALLBACK_PROJECTS = [
        {
            name: "Aplicación de Hábitos",
            description: "Aplicación interactiva para el seguimiento de rutinas diarias con métricas y recordatorios.",
            language: "JavaScript",
            stars: 0,
            htmlUrl: `https://github.com/${GITHUB_USERNAME}`,
            homepage: ""
        },
        {
            name: "Instalaciones Inteligentes",
            description: "Diseño y simulación de circuitos y automatismos eléctricos para sistemas residenciales.",
            language: "C++",
            stars: 0,
            htmlUrl: `https://github.com/${GITHUB_USERNAME}`,
            homepage: ""
        },
        {
            name: "Plataforma E-Commerce",
            description: "Tienda digital interactiva con catálogo dinámico, filtros por categoría y carrito.",
            language: "HTML / CSS",
            stars: 0,
            htmlUrl: `https://github.com/${GITHUB_USERNAME}`,
            homepage: ""
        },
        {
            name: "Task Flow Manager",
            description: "Herramienta de productividad ágil para organización y seguimiento con metodología Kanban.",
            language: "Java",
            stars: 0,
            htmlUrl: `https://github.com/${GITHUB_USERNAME}`,
            homepage: ""
        },
        {
            name: "Portfolio Interactivo",
            description: "Diseño web minimalista y accesible con transiciones dinámicas y diseño responsive.",
            language: "JavaScript",
            stars: 0,
            htmlUrl: `https://github.com/${GITHUB_USERNAME}`,
            homepage: ""
        }
    ];

    function formatRepoName(name) {
        if (!name) return "Proyecto";
        return name
            .replace(/[-_]+/g, " ")
            .replace(/\b\w/g, char => char.toUpperCase());
    }

    function isSafeHttpUrl(url) {
        if (!url || typeof url !== "string") return false;
        try {
            const parsed = new URL(url.trim());
            return parsed.protocol === "https:" || parsed.protocol === "http:";
        } catch {
            return false;
        }
    }

    function readGitHubCache() {
        try {
            const raw = localStorage.getItem(GITHUB_CACHE_KEY);
            if (!raw) return null;
            return JSON.parse(raw);
        } catch {
            return null;
        }
    }

    function writeGitHubCache(projects) {
        try {
            localStorage.setItem(
                GITHUB_CACHE_KEY,
                JSON.stringify({ timestamp: Date.now(), projects })
            );
        } catch {
            // Ignorar errores de almacenamiento (modo privado o cuota excedida)
        }
    }

    async function fetchGitHubProjects() {
        const cached = readGitHubCache();
        if (cached && Array.isArray(cached.projects) && cached.projects.length > 0) {
            if (Date.now() - cached.timestamp < GITHUB_CACHE_TTL) {
                return cached.projects;
            }
        }

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 6000);

        try {
            const response = await fetch(GITHUB_API_URL, {
                headers: { Accept: "application/vnd.github+json" },
                signal: controller.signal
            });
            clearTimeout(timeoutId);

            if (!response.ok) {
                throw new Error(`GitHub API HTTP ${response.status}`);
            }

            const repos = await response.json();
            if (!Array.isArray(repos)) {
                throw new Error("Formato inesperado de la API de GitHub");
            }

            // Excluir el repositorio de perfil (username/username)
            const withoutProfile = repos.filter(
                repo => repo && repo.name && repo.name.toLowerCase() !== GITHUB_USERNAME.toLowerCase()
            );

            // Priorizar repositorios propios (no forks), salvo que haya menos de 2
            const ownRepos = withoutProfile.filter(repo => !repo.fork);
            const candidates = ownRepos.length >= 2 ? ownRepos : withoutProfile;

            const mapped = candidates
                .sort((a, b) => {
                    const starDiff = (b.stargazers_count || 0) - (a.stargazers_count || 0);
                    if (starDiff !== 0) return starDiff;
                    return new Date(b.pushed_at || 0) - new Date(a.pushed_at || 0);
                })
                .slice(0, MAX_GITHUB_PROJECTS)
                .map(repo => ({
                    name: formatRepoName(repo.name),
                    description: repo.description || "Repositorio público desarrollado en GitHub.",
                    language: repo.language || "Proyecto",
                    stars: repo.stargazers_count || 0,
                    htmlUrl: isSafeHttpUrl(repo.html_url)
                        ? repo.html_url
                        : `https://github.com/${GITHUB_USERNAME}`,
                    homepage: isSafeHttpUrl(repo.homepage) ? repo.homepage.trim() : ""
                }));

            if (mapped.length === 0) {
                return cached?.projects?.length ? cached.projects : FALLBACK_PROJECTS;
            }

            writeGitHubCache(mapped);
            return mapped;
        } catch (error) {
            clearTimeout(timeoutId);
            console.warn("No se pudieron cargar los repositorios de GitHub, usando respaldo:", error);
            if (cached && Array.isArray(cached.projects) && cached.projects.length > 0) {
                return cached.projects;
            }
            return FALLBACK_PROJECTS;
        }
    }

    function createStarIcon() {
        const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.setAttribute("width", "14");
        svg.setAttribute("height", "14");
        svg.setAttribute("viewBox", "0 0 24 24");
        svg.setAttribute("fill", "none");
        svg.setAttribute("stroke", "currentColor");
        svg.setAttribute("stroke-width", "2");
        svg.setAttribute("stroke-linecap", "round");
        svg.setAttribute("stroke-linejoin", "round");
        svg.setAttribute("aria-hidden", "true");

        const polygon = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
        polygon.setAttribute(
            "points",
            "12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"
        );
        svg.appendChild(polygon);
        return svg;
    }

    function createProjectCardElement(project, index) {
        const article = document.createElement("article");
        article.className = "proyecto-card";
        article.dataset.index = String(index);
        article.style.setProperty("--card-accent", CARD_PALETTES[index % CARD_PALETTES.length]);
        article.style.setProperty("--active-tilt", index % 2 === 0 ? "-1.8deg" : "1.8deg");

        const preview = document.createElement("div");
        preview.className = "proyecto-preview";

        const details = document.createElement("div");
        details.className = "proyecto-detalles";

        const title = document.createElement("h3");
        title.textContent = project.name;

        const desc = document.createElement("p");
        desc.textContent = project.description;

        const meta = document.createElement("div");
        meta.className = "proyecto-meta";

        const stats = document.createElement("div");
        stats.className = "proyecto-stats";

        const starStat = document.createElement("span");
        starStat.className = "proyecto-stat";
        starStat.title = "Estrellas en GitHub";
        starStat.appendChild(createStarIcon());
        const starCount = document.createElement("span");
        starCount.textContent = String(project.stars);
        starStat.appendChild(starCount);
        stats.appendChild(starStat);

        const links = document.createElement("div");
        links.className = "proyecto-links";

        const codeLink = document.createElement("a");
        codeLink.className = "proyecto-link";
        codeLink.href = project.htmlUrl;
        codeLink.target = "_blank";
        codeLink.rel = "noopener noreferrer";
        codeLink.textContent = "GitHub ↗";
        codeLink.addEventListener("pointerdown", e => e.stopPropagation());
        codeLink.addEventListener("click", e => e.stopPropagation());
        links.appendChild(codeLink);

        if (project.homepage) {
            const demoLink = document.createElement("a");
            demoLink.className = "proyecto-link";
            demoLink.href = project.homepage;
            demoLink.target = "_blank";
            demoLink.rel = "noopener noreferrer";
            demoLink.textContent = "Demo ↗";
            demoLink.addEventListener("pointerdown", e => e.stopPropagation());
            demoLink.addEventListener("click", e => e.stopPropagation());
            links.appendChild(demoLink);
        }

        meta.appendChild(stats);
        meta.appendChild(links);

        details.appendChild(title);
        details.appendChild(desc);
        details.appendChild(meta);

        article.appendChild(preview);
        article.appendChild(details);
        return article;
    }

    function centerSkeletonTrack(viewport, track) {
        const activeSkeleton = track.querySelector(".proyecto-card.is-active");
        if (!activeSkeleton) return;
        const viewportCenter = viewport.offsetWidth / 2;
        const cardCenter = activeSkeleton.offsetLeft + activeSkeleton.offsetWidth / 2;
        track.style.transition = "none";
        track.style.transform = `translateX(${viewportCenter - cardCenter}px)`;
    }

    async function initProyectosCarousel() {
        const section = document.getElementById("proyectos");
        const carouselWrapper = document.getElementById("proyectosCarousel");
        const viewport = document.getElementById("carouselViewport");
        const track = document.getElementById("carouselTrack");
        const prevBtn = document.getElementById("carouselPrevBtn");
        const nextBtn = document.getElementById("carouselNextBtn");
        const indicatorsContainer = document.getElementById("carouselIndicators");

        if (!carouselWrapper || !viewport || !track) return;

        // Centrar las tarjetas skeleton mientras carga la API de GitHub
        centerSkeletonTrack(viewport, track);

        const projects = await fetchGitHubProjects();

        track.innerHTML = "";
        projects.forEach((project, idx) => {
            track.appendChild(createProjectCardElement(project, idx));
        });

        const originalCards = Array.from(track.querySelectorAll(".proyecto-card"));
        const totalOriginal = originalCards.length;
        if (totalOriginal === 0) return;

        // Si solo hubiera 1 proyecto, centrarlo sin bucle infinito
        if (totalOriginal === 1) {
            originalCards[0].classList.add("is-active");
            const viewportCenter = viewport.offsetWidth / 2;
            const cardCenter = originalCards[0].offsetLeft + originalCards[0].offsetWidth / 2;
            track.style.transition = "none";
            track.style.transform = `translateX(${viewportCenter - cardCenter}px)`;
            if (prevBtn) prevBtn.disabled = true;
            if (nextBtn) nextBtn.disabled = true;
            if (indicatorsContainer) indicatorsContainer.innerHTML = "";
            return;
        }

        if (prevBtn) prevBtn.disabled = false;
        if (nextBtn) nextBtn.disabled = false;

        // Crear clones para bucle infinito suave (2 al inicio y 2 al final)
        const cloneStart1 = originalCards[totalOriginal - 2].cloneNode(true);
        const cloneStart2 = originalCards[totalOriginal - 1].cloneNode(true);
        const cloneEnd1 = originalCards[0].cloneNode(true);
        const cloneEnd2 = originalCards[1].cloneNode(true);

        [cloneStart1, cloneStart2, cloneEnd1, cloneEnd2].forEach(clone => {
            clone.classList.add("is-clone");
            clone.setAttribute("aria-hidden", "true");
        });

        track.insertBefore(cloneStart2, track.firstChild);
        track.insertBefore(cloneStart1, track.firstChild);
        track.appendChild(cloneEnd1);
        track.appendChild(cloneEnd2);

        const allCards = Array.from(track.querySelectorAll(".proyecto-card"));
        const CLONES_BEFORE = 2;
        let currentIndex = CLONES_BEFORE; // Inicia en el primer proyecto real (índice 2)
        let isAnimating = false;

        // Crear puntos indicadores (dots)
        const dots = [];
            if (indicatorsContainer) {
                indicatorsContainer.innerHTML = "";
                for (let i = 0; i < totalOriginal; i++) {
                    const dot = document.createElement("button");
                    dot.className = "carousel-dot" + (i === 0 ? " is-active" : "");
                    dot.setAttribute("aria-label", `Ir al proyecto ${i + 1}`);
                    dot.addEventListener("click", () => {
                        moveToIndex(i + CLONES_BEFORE);
                        restartAutoplay();
                    });
                    indicatorsContainer.appendChild(dot);
                    dots.push(dot);
                }
            }

            // Obtener la posición del centro de la tarjeta respecto al viewport
            function getCenterOffset(index) {
                const card = allCards[index];
                if (!card) return 0;
                const viewportCenter = viewport.offsetWidth / 2;
                const cardCenter = card.offsetLeft + card.offsetWidth / 2;
                return viewportCenter - cardCenter;
            }

            function updateClasses() {
                allCards.forEach((card, idx) => {
                    card.classList.toggle("is-active", idx === currentIndex);
                });

                const activeRealIndex = ((currentIndex - CLONES_BEFORE) % totalOriginal + totalOriginal) % totalOriginal;
                dots.forEach((dot, idx) => {
                    dot.classList.toggle("is-active", idx === activeRealIndex);
                });
            }

            function updatePosition(animate = true) {
                if (animate) {
                    track.style.transition = "transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)";
                } else {
                    track.style.transition = "none";
                }
                const offset = getCenterOffset(currentIndex);
                track.style.transform = `translateX(${offset}px)`;
                updateClasses();
            }

            let animationTimeout = null;

            function moveToIndex(index) {
                if (isAnimating) return;
                isAnimating = true;
                currentIndex = index;
                updatePosition(true);

                clearTimeout(animationTimeout);
                animationTimeout = setTimeout(() => {
                    isAnimating = false;
            }, 600);
        }

        function nextSlide() {
            if (isAnimating) return;
            moveToIndex(currentIndex + 1);
        }

        function prevSlide() {
            if (isAnimating) return;
            moveToIndex(currentIndex - 1);
        }

        // Manejar salto invisible al llegar a los clones
        track.addEventListener("transitionend", (e) => {
            if (e.target !== track || e.propertyName !== "transform") return;
            isAnimating = false;
            clearTimeout(animationTimeout);

            if (currentIndex >= CLONES_BEFORE + totalOriginal) {
                currentIndex = currentIndex - totalOriginal;
                updatePosition(false);
            } else if (currentIndex < CLONES_BEFORE) {
                currentIndex = currentIndex + totalOriginal;
                updatePosition(false);
            }
        });

        // Clic en tarjetas laterales para centrarlas
        allCards.forEach((card, idx) => {
                card.addEventListener("click", (e) => {
                    if (wasDragging || e.target.closest("a")) return;
                    if (idx !== currentIndex) {
                        moveToIndex(idx);
                        restartAutoplay();
                    }
                });
            });

            // Botones Siguiente / Anterior
            if (nextBtn) {
                nextBtn.addEventListener("click", () => {
                    nextSlide();
                    restartAutoplay();
                });
            }

            if (prevBtn) {
                prevBtn.addEventListener("click", () => {
                    prevSlide();
                    restartAutoplay();
                });
            }

            // -------------------------------------------------------------
            // DESLIZADO AUTOMÁTICO (Autoplay)
            // -------------------------------------------------------------
            const AUTOPLAY_INTERVAL = 3500;
            let autoplayTimer = null;
            let restartTimer = null;
            let isHovered = false;
            let isPointerDown = false;
            let isInView = true;
            const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

            function startAutoplay() {
                stopAutoplay();
                if (prefersReducedMotion || !isInView || isHovered || isPointerDown) return;
                autoplayTimer = setInterval(() => {
                    nextSlide();
                }, AUTOPLAY_INTERVAL);
            }

            function stopAutoplay() {
                if (autoplayTimer) {
                    clearInterval(autoplayTimer);
                    autoplayTimer = null;
                }
                if (restartTimer) {
                    clearTimeout(restartTimer);
                    restartTimer = null;
                }
            }

            function restartAutoplay(delay = 3000) {
                stopAutoplay();
                    restartTimer = setTimeout(() => {
                        if (!isHovered && !isPointerDown) {
                            startAutoplay();
                        }
                    }, delay);
                }

                    const hoverTarget = section || carouselWrapper;
                    // Solo el ratón pausa el autoplay: en móvil un toque emula "mouseenter" y lo dejaba parado
                    hoverTarget.addEventListener("pointerenter", (e) => {
                        if (e.pointerType !== "mouse") return;
                        isHovered = true;
                        stopAutoplay();
                    });

                        hoverTarget.addEventListener("pointerleave", (e) => {
                            if (e.pointerType !== "mouse") return;
                            isHovered = false;
                            startAutoplay();
                        });

                        // Pausar el autoplay cuando el carrusel no está en pantalla (ahorra batería en móvil)
                        if ("IntersectionObserver" in window) {
                            isInView = false;
                            new IntersectionObserver((entries) => {
                                isInView = entries[0].isIntersecting;
                                if (isInView) {
                                    startAutoplay();
                                } else {
                                    stopAutoplay();
                                }
                            }, { threshold: 0.2 }).observe(carouselWrapper);
                        }

                        document.addEventListener("visibilitychange", () => {
                            if (document.hidden) {
                                stopAutoplay();
                            } else {
                                startAutoplay();
                            }
                        });

                        // -------------------------------------------------------------
                        // DESLIZADO MANUAL (Mouse Drag & Touch Swipe con Pointer Events)
                        // -------------------------------------------------------------
                        let startX = 0;
                        let startY = 0;
                        let currentDragOffset = 0;
                        let isDragging = false;
                        let wasDragging = false;
                        let baseTranslate = 0;
                        let dragStartTime = 0;

                        viewport.addEventListener("pointerdown", (e) => {
                            if (e.button !== undefined && e.button !== 0) return;
                            if (e.target.closest("a")) return;

                            isPointerDown = true;
                            isAnimating = false;
                            clearTimeout(animationTimeout);
                            wasDragging = false;
                            isDragging = false;
                            startX = e.clientX;
                            startY = e.clientY;
                            currentDragOffset = 0;
                            dragStartTime = Date.now();
                            baseTranslate = getCenterOffset(currentIndex);

                            stopAutoplay();
                        });

                        window.addEventListener("pointermove", (e) => {
                            if (!isPointerDown) return;

                            const diffX = e.clientX - startX;
                            const diffY = e.clientY - startY;

                            if (!isDragging) {
                                if (Math.abs(diffX) > 8 && Math.abs(diffX) > Math.abs(diffY)) {
                                    isDragging = true;
                                    wasDragging = true;
                                    viewport.classList.add("is-dragging");
                                    track.style.transition = "none";
                                }
                            }

                            if (isDragging) {
                                currentDragOffset = diffX;
                                track.style.transform = `translateX(${baseTranslate + diffX}px)`;
                                if (e.cancelable) e.preventDefault();
                            }
                        });

                            function endDrag() {
                                if (!isPointerDown) return;
                                isPointerDown = false;
                                viewport.classList.remove("is-dragging");

                                if (isDragging) {
                                    const dragTime = Date.now() - dragStartTime;
                                    const isFlick = dragTime < 280 && Math.abs(currentDragOffset) > 25;
                                    const threshold = 50;

                                    if (currentDragOffset < -threshold || (isFlick && currentDragOffset < 0)) {
                                        nextSlide();
                                    } else if (currentDragOffset > threshold || (isFlick && currentDragOffset > 0)) {
                                        prevSlide();
                                    } else {
                                        updatePosition(true);
                                    }

                                    setTimeout(() => {
                                        isDragging = false;
                                        wasDragging = false;
                                    }, 100);
                                }

                                restartAutoplay();
                            }

                            window.addEventListener("pointerup", endDrag);
                            window.addEventListener("pointercancel", endDrag);

                            // Navegación con teclado (Flechas Izquierda / Derecha)
                            carouselWrapper.setAttribute("tabindex", "0");
                            carouselWrapper.addEventListener("keydown", (e) => {
                                if (e.key === "ArrowLeft") {
                                    prevSlide();
                                    restartAutoplay();
                                } else if (e.key === "ArrowRight") {
                                    nextSlide();
                                    restartAutoplay();
                                }
                            });

                            // Reajuste responsivo al cambiar tamaño de pantalla
                            window.addEventListener("resize", () => {
                                updatePosition(false);
                            });

                            // Inicialización de posición y arranque automático
                            updatePosition(false);
                            startAutoplay();

                            window.addEventListener("load", () => {
                                updatePosition(false);
                            });
                        }

                        // Inicializar el carrusel cuando el DOM esté listo
                        if (document.readyState === "loading") {
                            document.addEventListener("DOMContentLoaded", initProyectosCarousel);
                        } else {
                            initProyectosCarousel();
                        }

/* ==========================================================================
   ANIMACIONES DE ENTRADA, SCROLL REVEAL Y NAVEGACIÓN ACTIVA
   ========================================================================== */

function initSiteAnimations() {
    const introOverlay = document.getElementById("introOverlay");
    const scrollProgress = document.getElementById("scrollProgress");
    const hero = document.querySelector(".hero");
    const navLinks = Array.from(document.querySelectorAll('.navbar a[href^="#"]'));

    // 1. Cortina de entrada minimalista + entrada escalonada del Hero
    setTimeout(() => {
        document.body.classList.add("is-entered");
        if (introOverlay) {
            introOverlay.classList.add("is-done");
            setTimeout(() => {
                introOverlay.style.display = "none";
            }, 800);
        }
    }, 850);

    // 2. Paralaje sutil en el resplandor ambiental del Hero
    if (hero) {
        let rafPending = false;
        let targetX = 0;
        let targetY = 0;

        hero.addEventListener("pointermove", (e) => {
            if (e.pointerType !== "mouse") return;
            const rect = hero.getBoundingClientRect();
            const relX = (e.clientX - rect.left) / rect.width - 0.5;
            const relY = (e.clientY - rect.top) / rect.height - 0.5;
            targetX = Math.round(relX * 36);
            targetY = Math.round(relY * 28);

            if (!rafPending) {
                rafPending = true;
                requestAnimationFrame(() => {
                    hero.style.setProperty("--mx", `${targetX}px`);
                    hero.style.setProperty("--my", `${targetY}px`);
                    rafPending = false;
                });
            }
        });

        hero.addEventListener("mouseleave", () => {
            hero.style.setProperty("--mx", "0px");
            hero.style.setProperty("--my", "0px");
        });
    }

    // 3. Aparición suave al hacer scroll (IntersectionObserver + respaldo por scroll)
    const revealSelectors = [
        ".proyectos-header",
        ".carousel-wrapper",
        ".sobre-mi-media",
        ".sobre-mi-content",
        ".highlight-card",
        ".trayectoria-header",
        "#trayectoriaTimeline",
        ".section-contacto h2",
        ".section-contacto a.mail",
        ".social-links"
    ];

    const revealElements = Array.from(document.querySelectorAll(revealSelectors.join(", ")));

    document.querySelectorAll(".highlight-card").forEach((card, idx) => {
        if (idx === 0) card.classList.add("reveal-delay-1");
        if (idx === 1) card.classList.add("reveal-delay-2");
        if (idx === 2) card.classList.add("reveal-delay-3");
    });

    function revealTarget(target) {
        if (target.classList.contains("is-visible") || !target.classList.contains("reveal")) return;
        target.classList.add("is-visible");
        setTimeout(() => {
            target.classList.remove("reveal", "reveal-delay-1", "reveal-delay-2", "reveal-delay-3", "is-visible");
        }, 1050);
    }

    if ("IntersectionObserver" in window) {
        revealElements.forEach(el => el.classList.add("reveal"));

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        revealTarget(entry.target);
                        observer.unobserve(entry.target);
                    }
                });
            },
            {
                threshold: 0.08,
                rootMargin: "0px 0px -30px 0px"
            }
        );

        revealElements.forEach(el => observer.observe(el));
    }

    // 4. Barra de progreso superior + enlace activo en la navbar + respaldo reveal
    const sections = navLinks
        .map(link => {
            const id = link.getAttribute("href").slice(1);
            const el = document.getElementById(id);
            return el ? { link, el } : null;
        })
        .filter(Boolean);

    let scrollRaf = false;

    function updateScrollUI() {
        scrollRaf = false;
        const scrollTop = window.scrollY || window.pageYOffset;
        const maxScroll = document.documentElement.scrollHeight - window.innerHeight;

        if (scrollProgress && maxScroll > 0) {
            const ratio = Math.min(1, Math.max(0, scrollTop / maxScroll));
            scrollProgress.style.transform = `scaleX(${ratio})`;
        }

        if (sections.length) {
            const triggerLine = window.innerHeight * 0.35;
            let activeItem = null;

            sections.forEach(item => {
                const top = item.el.getBoundingClientRect().top;
                if (top <= triggerLine) {
                    activeItem = item;
                }
            });

            navLinks.forEach(link => link.classList.remove("active"));
            if (activeItem) {
                activeItem.link.classList.add("active");
            }
        }

        const revealLimit = window.innerHeight * 0.92;
        revealElements.forEach(el => {
            if (el.classList.contains("reveal") && !el.classList.contains("is-visible")) {
                if (el.getBoundingClientRect().top <= revealLimit) {
                    revealTarget(el);
                }
            }
        });
    }

    window.addEventListener("scroll", () => {
        if (!scrollRaf) {
            scrollRaf = true;
            requestAnimationFrame(updateScrollUI);
        }
    }, { passive: true });

    updateScrollUI();
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initSiteAnimations);
} else {
    initSiteAnimations();
}
