/**
 * NeoCity: het 3D-onderdeel van Boulder Kingz.
 *
 * Dit bestand wordt alleen in de browser geladen (dynamische import vanuit
 * `src/app.js`). Het gebruikt:
 * - React met meerdere componenten en state/props,
 * - Three.js voor de 3D-scene,
 * - GSAP voor de animaties,
 * - ES6-modules, const/let, arrow functions en async code.
 *
 * De styling staat in `scss/neocity.scss` en wordt gecompileerd naar
 * `css/neocity.css`.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import htm from "htm";
import * as THREE from "three";
import { gsap } from "gsap";

const html = htm.bind(React.createElement);

/* ------------------------------------------------------------------ */
/* Three.js-scene                                                      */
/* ------------------------------------------------------------------ */

// bouwt de three.js-scene met de boulders
function bouwScene(container, { routes, circuits, onSelect }) {
  const breedte = Math.max(320, container.clientWidth || 640);
  const hoogte = Math.max(340, Math.min(540, Math.round(breedte * 0.58)));

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0d1f19);
  scene.fog = new THREE.Fog(0x0d1f19, 16, 38);

  const camera = new THREE.PerspectiveCamera(45, breedte / hoogte, 0.1, 120);
  camera.position.set(0, 8.5, 18);
  camera.lookAt(0, 2.4, 0);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(breedte, hoogte);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.classList.add("neocity-canvas");
  container.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xd8ffe9, 0x14251d, 0.85));

  const sleutel = new THREE.DirectionalLight(0xf4ffe6, 1.5);
  sleutel.position.set(8, 16, 10);
  sleutel.castShadow = true;
  sleutel.shadow.mapSize.set(1024, 1024);
  scene.add(sleutel);

  const neon = new THREE.PointLight(0xc9ef5f, 18, 26, 2);
  neon.position.set(-8, 6, 6);
  scene.add(neon);

  const vloer = new THREE.Mesh(
    new THREE.CircleGeometry(15, 64),
    new THREE.MeshStandardMaterial({ color: 0x16332a, roughness: 0.9, metalness: 0.05 })
  );
  vloer.rotation.x = -Math.PI / 2;
  vloer.receiveShadow = true;
  scene.add(vloer);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(11.2, 11.6, 96),
    new THREE.MeshBasicMaterial({ color: 0xc9ef5f, transparent: true, opacity: 0.4 })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.02;
  scene.add(ring);

  const wandMateriaal = new THREE.MeshStandardMaterial({ color: 0x1c4a3a, roughness: 0.85 });
  const achterwand = new THREE.Mesh(new THREE.BoxGeometry(24, 9, 0.4), wandMateriaal);
  achterwand.position.set(0, 4.5, -7.5);
  achterwand.receiveShadow = true;
  scene.add(achterwand);

  const boulders = [];
  const perRij = Math.min(5, Math.max(2, routes.length));
  const rijen = Math.max(1, Math.ceil(routes.length / perRij));

  routes.forEach((route, index) => {
    const circuit = circuits.find((item) => item.id === route.circuitId);
    const straal = 0.62 + (index % 3) * 0.09;
    const geometrie = new THREE.IcosahedronGeometry(straal, 0);
    const materiaal = new THREE.MeshStandardMaterial({
      color: new THREE.Color(circuit?.kleur ?? "#8a938d"),
      roughness: 0.38,
      metalness: 0.08,
      emissive: new THREE.Color(circuit?.kleur ?? "#8a938d"),
      emissiveIntensity: 0.12,
    });

    const mesh = new THREE.Mesh(geometrie, materiaal);
    const x = ((index % perRij) - (perRij - 1) / 2) * 2.35;
    const z = (Math.floor(index / perRij) - (rijen - 1) / 2) * 2.35 - 1.2;
    const y = 1.35 + (index % 2) * 0.35;

    mesh.position.set(x, y, z);
    mesh.rotation.set(index * 0.4, index * 0.7, index * 0.2);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.routeId = route.id;
    mesh.userData.basisY = y;

    scene.add(mesh);
    boulders.push(mesh);

    gsap.from(mesh.scale, {
      x: 0.01,
      y: 0.01,
      z: 0.01,
      duration: 0.7,
      delay: index * 0.05,
      ease: "back.out(1.7)",
    });
    gsap.to(mesh.position, {
      y: y + 0.16,
      duration: 2.2 + (index % 5) * 0.3,
      yoyo: true,
      repeat: -1,
      ease: "sine.inOut",
      delay: index * 0.06,
    });
    gsap.to(mesh.rotation, {
      y: mesh.rotation.y + Math.PI * 2,
      duration: 18 + (index % 4) * 4,
      repeat: -1,
      ease: "none",
    });
  });

  // Camera-intro en een rustige zijwaartse beweging.
  gsap.from(camera.position, { z: 30, y: 14, duration: 1.7, ease: "power3.out" });
  gsap.to(camera.position, {
    x: 2.2,
    duration: 10,
    yoyo: true,
    repeat: -1,
    ease: "sine.inOut",
    delay: 1.2,
  });
  gsap.fromTo(
    ring.scale,
    { x: 0.6, y: 0.6 },
    { x: 1, y: 1, duration: 1.6, ease: "power2.out" }
  );

  const raycaster = new THREE.Raycaster();
  const muis = new THREE.Vector2();

  // kiest een boulder bij een klik
  const kiesRoute = (event) => {
    const rect = renderer.domElement.getBoundingClientRect();
    muis.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    muis.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(muis, camera);
    const treffer = raycaster.intersectObjects(boulders, false)[0];
    if (treffer) onSelect(treffer.object.userData.routeId);
  };

  // laat de cursor zien of er iets te kiezen valt
  const hover = (event) => {
    const rect = renderer.domElement.getBoundingClientRect();
    muis.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    muis.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(muis, camera);
    const treffer = raycaster.intersectObjects(boulders, false)[0];
    renderer.domElement.style.cursor = treffer ? "pointer" : "grab";
  };

  renderer.domElement.addEventListener("click", kiesRoute);
  renderer.domElement.addEventListener("pointermove", hover);

  let animatieId = 0;
  let gestopt = false;

  // tekent steeds een nieuw beeld
  const teken = () => {
    if (gestopt) return;
    camera.lookAt(0, 2.4, 0);
    renderer.render(scene, camera);
    animatieId = requestAnimationFrame(teken);
  };
  teken();

  // past de scene aan de grootte van het scherm aan
  const herschaal = () => {
    const nieuweBreedte = Math.max(320, container.clientWidth || 640);
    const nieuweHoogte = Math.max(340, Math.min(540, Math.round(nieuweBreedte * 0.58)));
    camera.aspect = nieuweBreedte / nieuweHoogte;
    camera.updateProjectionMatrix();
    renderer.setSize(nieuweBreedte, nieuweHoogte);
  };

  const observer =
    typeof ResizeObserver !== "undefined" ? new ResizeObserver(herschaal) : null;
  observer?.observe(container);
  window.addEventListener("resize", herschaal);

  // vergroot de gekozen boulder
  const zetSelectie = (routeId) => {
    for (const mesh of boulders) {
      const gekozen = mesh.userData.routeId === Number(routeId);
      gsap.to(mesh.scale, {
        x: gekozen ? 1.45 : 1,
        y: gekozen ? 1.45 : 1,
        z: gekozen ? 1.45 : 1,
        duration: 0.45,
        ease: "back.out(2)",
      });
      gsap.to(mesh.material, {
        emissiveIntensity: gekozen ? 0.85 : 0.12,
        duration: 0.35,
      });
    }
  };

  // ruimt de scene en de listeners op
  const dispose = () => {
    gestopt = true;
    cancelAnimationFrame(animatieId);
    observer?.disconnect();
    window.removeEventListener("resize", herschaal);
    renderer.domElement.removeEventListener("click", kiesRoute);
    renderer.domElement.removeEventListener("pointermove", hover);
    gsap.killTweensOf(camera.position);
    for (const mesh of boulders) {
      gsap.killTweensOf(mesh.position);
      gsap.killTweensOf(mesh.rotation);
      gsap.killTweensOf(mesh.scale);
      gsap.killTweensOf(mesh.material);
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    gsap.killTweensOf(ring.scale);
    renderer.dispose();
    renderer.domElement.remove();
  };

  return { zetSelectie, dispose };
}

/* ------------------------------------------------------------------ */
/* React-componenten                                                   */
/* ------------------------------------------------------------------ */

// maakt de knoppen om een locatie te kiezen
function LocatieKiezer({ locaties, waarde, onChange }) {
  return html`
    <div className="neocity-locaties" role="group" aria-label="Locatie">
      ${locaties.map(
        (locatie) => html`
          <button
            key=${locatie.id}
            type="button"
            className=${`neocity-locatie ${locatie.id === waarde ? "is-actief" : ""}`}
            onClick=${() => onChange(locatie.id)}
          >
            <strong>${locatie.naam}</strong>
            <span>${locatie.plaats}</span>
          </button>
        `
      )}
    </div>
  `;
}

// maakt de legenda met circuits
function CircuitLegenda({ circuits, waarde, telling, onChange }) {
  const opties = [{ id: "alle", naam: "Alle", kleur: "#c9ef5f" }, ...circuits];
  return html`
    <div className="neocity-legenda" role="group" aria-label="Circuit">
      ${opties.map(
        (circuit) => html`
          <button
            key=${circuit.id}
            type="button"
            className=${`neocity-chip ${circuit.id === waarde ? "is-actief" : ""}`}
            style=${{ "--c": circuit.kleur }}
            onClick=${() => onChange(circuit.id)}
          >
            <span className="neocity-chip-dot"></span>
            ${circuit.naam}
            <small>${circuit.id === "alle" ? telling.totaal : telling.perCircuit[circuit.id] ?? 0}</small>
          </button>
        `
      )}
    </div>
  `;
}

// maakt de lijst met routes
function RouteLijst({ routes, circuits, geselecteerdId, onSelect }) {
  if (!routes.length) {
    return html`<p className="neocity-leeg">Geen routes in dit circuit op deze locatie.</p>`;
  }

  return html`
    <ul className="neocity-routes">
      ${routes.map((route) => {
        const circuit = circuits.find((item) => item.id === route.circuitId);
        return html`
          <li key=${route.id}>
            <button
              type="button"
              className=${`neocity-route ${route.id === geselecteerdId ? "is-actief" : ""}`}
              style=${{ "--c": circuit?.kleur ?? "#8a938d" }}
              onClick=${() => onSelect(route.id)}
            >
              <span className="neocity-route-kleur"></span>
              <span className="neocity-route-naam">${route.naam}</span>
              <span className="neocity-route-graad">${route.graad}</span>
            </button>
          </li>
        `;
      })}
    </ul>
  `;
}

// maakt het infoblok naast de scene
function InfoPane({ route, circuit, aantal, locatieNaam }) {
  return html`
    <aside className="neocity-info">
      <p className="neocity-eyebrow">NeoCity · 3D-hal</p>
      <h3>${route ? route.naam : "Kies een blok"}</h3>
      ${
        route
          ? html`
              <dl className="neocity-meta">
                <div><dt>Locatie</dt><dd>${locatieNaam}</dd></div>
                <div><dt>Graad</dt><dd>${route.graad}</dd></div>
                <div><dt>Circuit</dt><dd>${circuit?.naam ?? "—"}</dd></div>
                <div><dt>Setter</dt><dd>${route.setter || "onbekend"}</dd></div>
              </dl>
              <p className="neocity-hint">
                Klik op een ander blok in de scene of in de lijst. De camera en de
                uitvergrote steen laten zien welke route je hebt gekozen.
              </p>
            `
          : html`
              <p className="neocity-hint">
                ${aantal} routes op deze locatie. Klik op een blok in de 3D-scene om
                de gegevens te zien. Sleep niet nodig: de camera beweegt zelf.
              </p>
            `
      }
    </aside>
  `;
}

// zet de 3d-scene in het scherm
function Scene3D({ routes, circuits, geselecteerdId, onSelect }) {
  const houder = useRef(null);
  const api = useRef(null);

  useEffect(() => {
    if (!houder.current) return undefined;
    api.current = bouwScene(houder.current, { routes, circuits, onSelect });
    return () => {
      api.current?.dispose();
      api.current = null;
    };
  }, [routes, circuits, onSelect]);

  useEffect(() => {
    api.current?.zetSelectie(geselecteerdId);
  }, [geselecteerdId]);

  return html`<div className="neocity-scene" ref=${houder}></div>`;
}

// houdt de gekozen locatie circuit en route bij
function NeoCityApp({ locaties, circuits, routes, locatieId, onLocatie }) {
  const [actieveLocatie, setActieveLocatie] = useState(locatieId ?? locaties[0]?.id);
  const [actiefCircuit, setActiefCircuit] = useState("alle");
  const [geselecteerdId, setGeselecteerdId] = useState(null);

  const locatie = locaties.find((item) => item.id === actieveLocatie) ?? locaties[0];

  const routesVoorLocatie = useMemo(
    () => routes.filter((route) => !route.locatieId || route.locatieId === actieveLocatie),
    [routes, actieveLocatie]
  );

  const zichtbareRoutes = useMemo(
    () =>
      actiefCircuit === "alle"
        ? routesVoorLocatie
        : routesVoorLocatie.filter((route) => route.circuitId === actiefCircuit),
    [routesVoorLocatie, actiefCircuit]
  );

  const telling = useMemo(() => {
    const perCircuit = {};
    for (const route of routesVoorLocatie) {
      perCircuit[route.circuitId] = (perCircuit[route.circuitId] ?? 0) + 1;
    }
    return { totaal: routesVoorLocatie.length, perCircuit };
  }, [routesVoorLocatie]);

  const geselecteerd = zichtbareRoutes.find((route) => route.id === geselecteerdId) ?? null;
  const geselecteerdCircuit = geselecteerd
    ? circuits.find((item) => item.id === geselecteerd.circuitId)
    : null;

  // wisselt van locatie
  const kiesLocatie = useCallback(
    (id) => {
      setActieveLocatie(id);
      setGeselecteerdId(null);
      onLocatie?.(id);
    },
    [onLocatie]
  );

  // kiest een route
  const kiesRoute = useCallback((id) => setGeselecteerdId(id), []);

  return html`
    <div className="neocity">
      <div className="neocity-balk">
        <${LocatieKiezer} locaties=${locaties} waarde=${actieveLocatie} onChange=${kiesLocatie} />
        <${CircuitLegenda}
          circuits=${circuits}
          waarde=${actiefCircuit}
          telling=${telling}
          onChange=${setActiefCircuit}
        />
      </div>

      <div className="neocity-grid">
        <${Scene3D}
          routes=${zichtbareRoutes}
          circuits=${circuits}
          geselecteerdId=${geselecteerdId}
          onSelect=${kiesRoute}
        />
        <div className="neocity-zij">
          <${InfoPane}
            route=${geselecteerd}
            circuit=${geselecteerdCircuit}
            aantal=${zichtbareRoutes.length}
            locatieNaam=${locatie?.naam ?? "—"}
          />
          <${RouteLijst}
            routes=${zichtbareRoutes}
            circuits=${circuits}
            geselecteerdId=${geselecteerdId}
            onSelect=${kiesRoute}
          />
        </div>
      </div>
    </div>
  `;
}

/* ------------------------------------------------------------------ */
/* Mount/unmount                                                       */
/* ------------------------------------------------------------------ */

let actieveRoot = null;

// stopt de react-app en ruimt de three.js-scene op
export function unmountNeoCity() {
  if (!actieveRoot) return;
  actieveRoot.unmount();
  actieveRoot = null;
}

// start de react-app in de container
export function mountNeoCity(container, props) {
  unmountNeoCity();
  container.innerHTML = "";
  actieveRoot = createRoot(container);
  actieveRoot.render(html`<${NeoCityApp} ...${props} />`);
  return actieveRoot;
}
