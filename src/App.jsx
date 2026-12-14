import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { MODULES, ROADMAP_WEEKS, CORE, OPTIONAL, calculateProgress, routeFor, taskResources as resourcesForTask } from './course.js'
import { Start, Lesson, Checkpoint } from './Study.jsx'

const STORAGE_KEY = 'vdl_appsec_roadmap_v1';
const SYNC_CONFIG_KEY = 'vdl_appsec_gist_sync_v1';
const GIST_FILENAME = 'appsec-roadmap-sync.json';

// ============================================================================
// ИКОНКА МИНИАТЮРЫ В БРАУЗЕРЕ (FAVICON SVG)
// ============================================================================

const FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <clipPath id="half-left"><rect x="0" y="0" width="256" height="512"/></clipPath>
    <clipPath id="half-right"><rect x="256" y="0" width="256" height="512"/></clipPath>
  </defs>
  <polygon points="38,32 474,32 434,416 256,480 78,416" fill="#4f8560"/>
  <polygon points="256,32 474,32 434,416 256,480" fill="#5b976e"/>
  <polygon points="86,78 426,78 394,386 256,436 118,386" fill="#5ec483"/>
  <polygon points="256,78 426,78 394,386 256,436" fill="#69d48f"/>
  <polygon points="222,182 238,212 184,246 215,267 272,168 378,242 284,308 266,278 326,242 284,213 224,316 134,246" fill="#4f8560" clip-path="url(#half-left)"/>
  <polygon points="222,182 238,212 184,246 215,267 272,168 378,242 284,308 266,278 326,242 284,213 224,316 134,246" fill="#5b976e" clip-path="url(#half-right)"/>
</svg>`;

const FAVICON_DATA_URI = `data:image/svg+xml,${encodeURIComponent(FAVICON_SVG)}`;

// ============================================================================
// ХЕЛПЕРЫ ОБЛАЧНОЙ СИНХРОНИЗАЦИИ ЧЕРЕЗ GITHUB GIST API
// ============================================================================

async function githubGistFetch(path, token, options = {}) {
  const res = await fetch(`https://api.github.com${path}`, {
    ...options,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token.trim()}`,
      'Content-Type': 'application/json',
      ...options.headers
    }
  });
  if (!res.ok) {
    let details = '';
    try {
      const errJson = await res.json();
      details = errJson.message || '';
    } catch {
      details = res.statusText;
    }
    throw new Error(`GitHub API (${res.status}): ${details}`);
  }
  return res.json();
}

async function findExistingRoadmapGist(token) {
  const gists = await githubGistFetch('/gists?per_page=100', token);
  if (!Array.isArray(gists)) return null;
  return gists.find((g) => g.files && g.files[GIST_FILENAME]) || null;
}

async function readRoadmapFromGist(token, gistId) {
  const gist = await githubGistFetch(`/gists/${gistId.trim()}`, token);
  const file = gist.files?.[GIST_FILENAME];
  if (!file) {
    throw new Error(`Файл ${GIST_FILENAME} не найден внутри указанного Gist.`);
  }
  let rawContent = file.content;
  if (file.truncated && file.raw_url) {
    const rawRes = await fetch(file.raw_url);
    rawContent = await rawRes.text();
  }
  const parsed = JSON.parse(rawContent);
  return { gistId: gist.id, data: parsed };
}

async function createRoadmapGist(token, payload) {
  const gist = await githubGistFetch('/gists', token, {
    method: 'POST',
    body: JSON.stringify({
      description: 'VDL / AppSec Roadmap - Синхронизация прогресса (28 недель)',
      public: false,
      files: {
        [GIST_FILENAME]: {
          content: JSON.stringify(payload, null, 2)
        }
      }
    })
  });
  return gist.id;
}

async function updateRoadmapGist(token, gistId, payload) {
  await githubGistFetch(`/gists/${gistId.trim()}`, token, {
    method: 'PATCH',
    body: JSON.stringify({
      files: {
        [GIST_FILENAME]: {
          content: JSON.stringify(payload, null, 2)
        }
      }
    })
  });
}

// ============================================================================
// СПРАВОЧНИК ТЕМ И ОПИСАНИЙ ДЛЯ АРХИВА РЕСУРСОВ
// ============================================================================

const ARCHIVE_TOPICS = [
  { id: 'all', label: 'Все темы' },
  { id: 'linux_bash', label: 'Linux и Bash' },
  { id: 'net_http', label: 'Сети и HTTP' },
  { id: 'git_python', label: 'Git и Python' },
  { id: 'web', label: 'SSDLC и веб-разработка' },
  { id: 'api_threat', label: 'API и Threat Modeling' },
  { id: 'docker_k8s', label: 'Docker и Kubernetes' },
  { id: 'cicd', label: 'CI/CD и отчёты' },
  { id: 'llm_agents', label: 'ИИ и агенты' },
  { id: 'career_prep', label: 'Подготовка к собесам' }
];

function ResourceIllustration({ type, code }) {
  const stroke = '#f7f4ef';
  const dim = '#f7f4ef';

  return (
    <div className="relative w-full h-[235px] bg-[#262626] border border-[#f7f4ef]/25 overflow-hidden select-none">
      <svg
        viewBox="0 0 480 235"
        className="w-full h-full block transition-transform duration-300 group-hover:scale-[1.02]"
        role="img"
        aria-label={`Техническая схема по теме ${type}`}
      >
        <defs>
          <pattern id={`grid-${code}`} width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 24 0 L 0 0 0 24" fill="none" stroke={stroke} strokeWidth="0.35" opacity="0.12" />
          </pattern>
        </defs>
        <rect width="480" height="235" fill={`url(#grid-${code})`} />

        <path d="M 10 18 L 10 10 L 18 10" fill="none" stroke={stroke} strokeWidth="0.8" opacity="0.55" />
        <path d="M 462 10 L 470 10 L 470 18" fill="none" stroke={stroke} strokeWidth="0.8" opacity="0.55" />
        <path d="M 10 217 L 10 225 L 18 225" fill="none" stroke={stroke} strokeWidth="0.8" opacity="0.55" />
        <path d="M 462 225 L 470 225 L 470 217" fill="none" stroke={stroke} strokeWidth="0.8" opacity="0.55" />

        {type === 'linux' && (
          <g stroke={stroke} fill="none">
            <rect x="44" y="34" width="170" height="162" strokeWidth="1.1" />
            <line x1="44" y1="54" x2="214" y2="54" strokeWidth="0.8" />
            <text x="54" y="47" fill={stroke} stroke="none" fontSize="9" opacity="0.85">TERMINAL // SH</text>
            <text x="54" y="76" fill={stroke} stroke="none" fontSize="9.5" opacity="0.9">$ ls -la /etc/ssh</text>
            <text x="54" y="96" fill={stroke} stroke="none" fontSize="9" opacity="0.65">-rw-r--r-- root sshd_config</text>
            <text x="54" y="114" fill={stroke} stroke="none" fontSize="9" opacity="0.65">drwx------ root .ssh/</text>
            <text x="54" y="136" fill={stroke} stroke="none" fontSize="9.5" opacity="0.9">$ systemctl status ufw</text>
            <rect x="54" y="150" width="146" height="28" strokeWidth="0.7" strokeDasharray="3 3" opacity="0.7" />
            <text x="62" y="167" fill={stroke} stroke="none" fontSize="9" opacity="0.85">chmod 640 // rw-r-----</text>

            <line x1="214" y1="115" x2="270" y2="115" strokeWidth="0.9" strokeDasharray="3 3" />
            <rect x="270" y="99" width="44" height="32" strokeWidth="1.2" />
            <text x="292" y="119" textAnchor="middle" fill={stroke} stroke="none" fontSize="11">/</text>

            <path d="M 314 115 L 344 115 L 344 54 L 368 54" strokeWidth="0.9" />
            <path d="M 344 115 L 368 115" strokeWidth="0.9" />
            <path d="M 344 115 L 344 176 L 368 176" strokeWidth="0.9" />

            <rect x="368" y="40" width="68" height="28" strokeWidth="1" />
            <text x="402" y="57" textAnchor="middle" fill={stroke} stroke="none" fontSize="9.5">/etc</text>
            <rect x="368" y="101" width="68" height="28" strokeWidth="1" />
            <text x="402" y="118" textAnchor="middle" fill={stroke} stroke="none" fontSize="9.5">/var/log</text>
            <rect x="368" y="162" width="68" height="28" strokeWidth="1" />
            <text x="402" y="179" textAnchor="middle" fill={stroke} stroke="none" fontSize="9.5">/proc</text>
          </g>
        )}

        {type === 'network' && (
          <g stroke={stroke} fill="none">
            {[0, 1, 2, 3].map((i) => {
              const y = 46 + i * 32;
              const labels = ['L7 APP', 'L4 TCP', 'L3 IP', 'L2 ETH'];
              return (
                <g key={i}>
                  <polygon
                    points={`130,${y} 215,${y + 20} 130,${y + 40} 45,${y + 20}`}
                    strokeWidth={i === 1 ? '1.4' : '0.85'}
                    fill={i === 1 ? '#f7f4ef' : 'none'}
                    fillOpacity={i === 1 ? '0.1' : '0'}
                  />
                  <text x="130" y={y + 23} textAnchor="middle" fill={stroke} stroke="none" fontSize="8.5" opacity="0.9">
                    {labels[i]}
                  </text>
                </g>
              );
            })}

            <line x1="276" y1="42" x2="276" y2="196" strokeWidth="1.1" />
            <line x1="416" y1="42" x2="416" y2="196" strokeWidth="1.1" />
            <text x="276" y="34" textAnchor="middle" fill={stroke} stroke="none" fontSize="9">CLIENT</text>
            <text x="416" y="34" textAnchor="middle" fill={stroke} stroke="none" fontSize="9">SERVER</text>

            <line x1="276" y1="68" x2="412" y2="92" strokeWidth="1" />
            <text x="346" y="74" textAnchor="middle" fill={stroke} stroke="none" fontSize="8.5">SYN [SEQ=0]</text>

            <line x1="416" y1="112" x2="280" y2="136" strokeWidth="1" strokeDasharray="4 2" />
            <text x="346" y="118" textAnchor="middle" fill={stroke} stroke="none" fontSize="8.5">SYN-ACK</text>

            <line x1="276" y1="156" x2="412" y2="180" strokeWidth="1" />
            <text x="346" y="162" textAnchor="middle" fill={stroke} stroke="none" fontSize="8.5">ACK // ESTABLISHED</text>
          </g>
        )}

        {type === 'http' && (
          <g stroke={stroke} fill="none">
            <rect x="34" y="74" width="90" height="86" strokeWidth="1.1" />
            <text x="79" y="113" textAnchor="middle" fill={stroke} stroke="none" fontSize="10">BROWSER</text>
            <text x="79" y="129" textAnchor="middle" fill={stroke} stroke="none" fontSize="8" opacity="0.65">SOP / CORS</text>

            <rect x="148" y="92" width="66" height="50" strokeWidth="0.8" strokeDasharray="3 3" />
            <text x="181" y="120" textAnchor="middle" fill={stroke} stroke="none" fontSize="8.5">TLS 1.3</text>
            <line x1="124" y1="117" x2="236" y2="117" strokeWidth="1.1" />

            <rect x="236" y="54" width="94" height="126" strokeWidth="1.4" fill="#f7f4ef" fillOpacity="0.08" />
            <text x="283" y="96" textAnchor="middle" fill={stroke} stroke="none" fontSize="10">NGINX</text>
            <text x="283" y="112" textAnchor="middle" fill={stroke} stroke="none" fontSize="8" opacity="0.7">REVERSE PROXY</text>
            <line x1="248" y1="128" x2="318" y2="128" strokeWidth="0.6" opacity="0.6" />
            <text x="283" y="144" textAnchor="middle" fill={stroke} stroke="none" fontSize="7.5" opacity="0.8">CSP / HSTS</text>
            <text x="283" y="158" textAnchor="middle" fill={stroke} stroke="none" fontSize="7.5" opacity="0.8">SameSite</text>

            <line x1="330" y1="117" x2="366" y2="117" strokeWidth="1.1" />
            <rect x="366" y="74" width="80" height="86" strokeWidth="1.1" />
            <text x="406" y="114" textAnchor="middle" fill={stroke} stroke="none" fontSize="10">APP</text>
            <text x="406" y="130" textAnchor="middle" fill={stroke} stroke="none" fontSize="8" opacity="0.65">:8000</text>
          </g>
        )}

        {type === 'git' && (
          <g stroke={stroke} fill="none">
            <line x1="56" y1="84" x2="424" y2="84" strokeWidth="1.4" />
            <text x="56" y="68" fill={stroke} stroke="none" fontSize="9" opacity="0.85">MAIN [PROTECTED]</text>
            {[84, 176, 304, 396].map((cx, i) => (
              <circle key={i} cx={cx} cy="84" r="6" fill={i === 3 ? '#f7f4ef' : '#262626'} strokeWidth="1.3" />
            ))}

            <path d="M 176 84 C 200 84, 200 154, 224 154 L 276 154 C 296 154, 296 84, 304 84" strokeWidth="1" strokeDasharray="4 2" />
            <circle cx="236" cy="154" r="5.5" fill="#262626" strokeWidth="1.2" />
            <text x="236" y="176" textAnchor="middle" fill={stroke} stroke="none" fontSize="8.5" opacity="0.8">FEAT / PR</text>

            <rect x="278" y="112" width="118" height="32" strokeWidth="1" />
            <text x="337" y="131" textAnchor="middle" fill={stroke} stroke="none" fontSize="8.5">PRE-COMMIT HOOK</text>
            <line x1="304" y1="90" x2="304" y2="112" strokeWidth="0.8" strokeDasharray="2 2" />
          </g>
        )}

        {type === 'python' && (
          <g stroke={stroke} fill="none">
            <rect x="40" y="54" width="112" height="126" strokeWidth="1.1" />
            <text x="96" y="76" textAnchor="middle" fill={stroke} stroke="none" fontSize="9.5">JSON / API</text>
            <line x1="52" y1="86" x2="140" y2="86" strokeWidth="0.6" opacity="0.5" />
            <text x="52" y="106" fill={stroke} stroke="none" fontSize="8.5" opacity="0.75">{'{ "api": true,'}</text>
            <text x="52" y="124" fill={stroke} stroke="none" fontSize="8.5" opacity="0.75">{'  "auth": "jwt",'}</text>
            <text x="52" y="142" fill={stroke} stroke="none" fontSize="8.5" opacity="0.75">{'  "tls": 1.3 }'}</text>

            <line x1="152" y1="117" x2="188" y2="117" strokeWidth="1.1" />
            <rect x="188" y="64" width="110" height="106" strokeWidth="1.4" fill="#f7f4ef" fillOpacity="0.08" />
            <text x="243" y="106" textAnchor="middle" fill={stroke} stroke="none" fontSize="10.5">FASTAPI</text>
            <text x="243" y="124" textAnchor="middle" fill={stroke} stroke="none" fontSize="8" opacity="0.75">PYDANTIC + ORM</text>
            <text x="243" y="142" textAnchor="middle" fill={stroke} stroke="none" fontSize="8" opacity="0.65">PYTEST</text>

            <line x1="298" y1="117" x2="334" y2="117" strokeWidth="1.1" />
            <ellipse cx="386" cy="80" rx="46" ry="14" strokeWidth="1.1" />
            <path d="M 340 80 L 340 156 A 46 14 0 0 0 432 156 L 432 80" strokeWidth="1.1" />
            <path d="M 340 118 A 46 14 0 0 0 432 118" strokeWidth="0.7" strokeDasharray="3 3" />
            <text x="386" y="144" textAnchor="middle" fill={stroke} stroke="none" fontSize="9">SQLITE</text>
          </g>
        )}

        {type === 'websec' && (
          <g stroke={stroke} fill="none">
            <rect x="34" y="80" width="86" height="74" strokeWidth="1.1" />
            <text x="77" y="120" textAnchor="middle" fill={stroke} stroke="none" fontSize="9.5">CLIENT</text>

            <line x1="120" y1="104" x2="176" y2="104" strokeWidth="1" />
            <line x1="176" y1="130" x2="120" y2="130" strokeWidth="1" strokeDasharray="3 3" />

            <rect x="176" y="44" width="128" height="146" strokeWidth="1.4" fill="#f7f4ef" fillOpacity="0.08" />
            <text x="240" y="68" textAnchor="middle" fill={stroke} stroke="none" fontSize="10">API CONTRACT</text>
            <line x1="188" y1="78" x2="292" y2="78" strokeWidth="0.7" opacity="0.6" />
            <text x="190" y="98" fill={stroke} stroke="none" fontSize="8" opacity="0.85">GET /notes</text>
            <text x="190" y="118" fill={stroke} stroke="none" fontSize="8" opacity="0.75">200 OK</text>
            <text x="190" y="138" fill={stroke} stroke="none" fontSize="8" opacity="0.75">application/json</text>
            <rect x="190" y="152" width="100" height="22" strokeWidth="0.8" />
            <text x="240" y="166" textAnchor="middle" fill={stroke} stroke="none" fontSize="8">RESPONSE MODEL</text>

            <line x1="304" y1="104" x2="360" y2="104" strokeWidth="1" />
            <line x1="360" y1="130" x2="304" y2="130" strokeWidth="1" strokeDasharray="3 3" />

            <rect x="360" y="80" width="86" height="74" strokeWidth="1.1" />
            <text x="403" y="114" textAnchor="middle" fill={stroke} stroke="none" fontSize="9.5">SERVICE</text>
            <text x="403" y="130" textAnchor="middle" fill={stroke} stroke="none" fontSize="8" opacity="0.65">FASTAPI</text>
          </g>
        )}

        {type === 'api_threat' && (
          <g stroke={stroke} fill="none">
            <rect x="150" y="28" width="296" height="178" strokeWidth="1" strokeDasharray="6 4" opacity="0.8" />
            <text x="160" y="44" fill={stroke} stroke="none" fontSize="8" opacity="0.75">TRUST BOUNDARY // STRIDE</text>

            <rect x="34" y="88" width="80" height="58" strokeWidth="1.2" />
            <text x="74" y="120" textAnchor="middle" fill={stroke} stroke="none" fontSize="9.5">ACTOR</text>

            <line x1="114" y1="117" x2="188" y2="117" strokeWidth="1.1" />

            <circle cx="232" cy="117" r="44" strokeWidth="1.3" fill="#f7f4ef" fillOpacity="0.06" />
            <text x="232" y="113" textAnchor="middle" fill={stroke} stroke="none" fontSize="9.5">REST / GQL</text>
            <text x="232" y="128" textAnchor="middle" fill={stroke} stroke="none" fontSize="8" opacity="0.75">ACCESS POLICY</text>

            <line x1="276" y1="117" x2="328" y2="117" strokeWidth="1.1" />

            <line x1="328" y1="94" x2="424" y2="94" strokeWidth="1.2" />
            <line x1="328" y1="140" x2="424" y2="140" strokeWidth="1.2" />
            <text x="376" y="121" textAnchor="middle" fill={stroke} stroke="none" fontSize="9.5">DATA STORE</text>

            <text x="164" y="192" fill={stroke} stroke="none" fontSize="8.5" opacity="0.8">S - T - R - I - D - E  //  DFD MAP</text>
          </g>
        )}

        {type === 'docker' && (
          <g stroke={stroke} fill="none">
            {[0, 1, 2].map((i) => {
              const y = 40 + i * 44;
              const titles = ['LAYER 03 // APP (USER NON-ROOT)', 'LAYER 02 // DEPENDENCIES', 'LAYER 01 // SLIM BASE IMAGE'];
              return (
                <g key={i}>
                  <polygon
                    points={`170,${y} 290,${y + 24} 170,${y + 48} 50,${y + 24}`}
                    strokeWidth={i === 0 ? '1.4' : '1'}
                    fill={i === 0 ? '#f7f4ef' : 'none'}
                    fillOpacity={i === 0 ? '0.1' : '0'}
                  />
                  <line x1="290" y1={y + 24} x2="324" y2={y + 24} strokeWidth="0.8" />
                  <text x="330" y={y + 27} fill={stroke} stroke="none" fontSize="8.5" opacity="0.9">
                    {titles[i]}
                  </text>
                </g>
              );
            })}
            <text x="50" y="210" fill={stroke} stroke="none" fontSize="8.5" opacity="0.7">
              MULTI-STAGE BUILD // NO DOCKER.SOCK // HADOLINT
            </text>
          </g>
        )}

        {type === 'k8s' && (
          <g stroke={stroke} fill="none">
            <rect x="34" y="42" width="110" height="150" strokeWidth="1.2" />
            <text x="89" y="66" textAnchor="middle" fill={stroke} stroke="none" fontSize="9.5">CONTROL PLANE</text>
            <line x1="46" y1="78" x2="132" y2="78" strokeWidth="0.6" opacity="0.5" />
            <rect x="48" y="92" width="82" height="24" strokeWidth="0.8" />
            <text x="89" y="107" textAnchor="middle" fill={stroke} stroke="none" fontSize="8">API SERVER</text>
            <rect x="48" y="128" width="82" height="24" strokeWidth="0.8" />
            <text x="89" y="143" textAnchor="middle" fill={stroke} stroke="none" fontSize="8">RBAC / ETCD</text>

            <line x1="144" y1="117" x2="184" y2="117" strokeWidth="1" strokeDasharray="3 3" />

            <rect x="184" y="42" width="262" height="150" strokeWidth="1.1" strokeDasharray="5 3" />
            <text x="196" y="60" fill={stroke} stroke="none" fontSize="8.5" opacity="0.8">NAMESPACE: PROD // NETWORKPOLICY</text>

            {[0, 1].map((idx) => (
              <g key={idx}>
                <rect x={202 + idx * 118} y="76" width="104" height="94" strokeWidth="1.2" fill="#f7f4ef" fillOpacity="0.06" />
                <text x={254 + idx * 118} y="102" textAnchor="middle" fill={stroke} stroke="none" fontSize="9.5">POD 0{idx + 1}</text>
                <text x={254 + idx * 118} y="122" textAnchor="middle" fill={stroke} stroke="none" fontSize="7.5" opacity="0.75">runAsNonRoot</text>
                <text x={254 + idx * 118} y="138" textAnchor="middle" fill={stroke} stroke="none" fontSize="7.5" opacity="0.75">readOnlyRootFS</text>
                <text x={254 + idx * 118} y="154" textAnchor="middle" fill={stroke} stroke="none" fontSize="7.5" opacity="0.75">drop: ALL</text>
              </g>
            ))}
          </g>
        )}

        {type === 'cicd' && (
          <g stroke={stroke} fill="none">
            <line x1="36" y1="118" x2="444" y2="118" strokeWidth="1.2" />
            {[
              { x: 46, title: 'CODE', sub: 'REVIEW' },
              { x: 146, title: 'TEST', sub: 'PYTEST' },
              { x: 246, title: 'BUILD', sub: 'SBOM' },
              { x: 346, title: 'RELEASE', sub: 'APPROVAL' }
            ].map((gate, idx) => (
              <g key={idx}>
                <rect x={gate.x} y="76" width="84" height="84" fill="#262626" strokeWidth="1.2" />
                <rect x={gate.x} y="76" width="84" height="22" fill="#f7f4ef" fillOpacity="0.12" strokeWidth="0.8" />
                <text x={gate.x + 42} y="90" textAnchor="middle" fill={stroke} stroke="none" fontSize="8">GATE 0{idx + 1}</text>
                <text x={gate.x + 42} y="120" textAnchor="middle" fill={stroke} stroke="none" fontSize="9.5">{gate.title}</text>
                <text x={gate.x + 42} y="138" textAnchor="middle" fill={stroke} stroke="none" fontSize="7.5" opacity="0.7">{gate.sub}</text>
              </g>
            ))}
            <text x="46" y="192" fill={stroke} stroke="none" fontSize="8.5" opacity="0.75">
              COMMIT -&gt; QUALITY GATES -&gt; DEFECTDOJO -&gt; PROD
            </text>
          </g>
        )}

        {type === 'ai_llm' && (
          <g stroke={stroke} fill="none">
            <rect x="28" y="84" width="74" height="66" strokeWidth="1.1" />
            <text x="65" y="114" textAnchor="middle" fill={stroke} stroke="none" fontSize="9">PROMPT</text>
            <text x="65" y="129" textAnchor="middle" fill={stroke} stroke="none" fontSize="7.5" opacity="0.7">USER INPUT</text>

            <line x1="102" y1="117" x2="128" y2="117" strokeWidth="1" />

            <rect x="128" y="54" width="96" height="126" strokeWidth="1.4" fill="#f7f4ef" fillOpacity="0.09" />
            <text x="176" y="84" textAnchor="middle" fill={stroke} stroke="none" fontSize="9.5">ACCESS POLICY</text>
            <line x1="140" y1="94" x2="212" y2="94" strokeWidth="0.6" opacity="0.5" />
            <text x="176" y="114" textAnchor="middle" fill={stroke} stroke="none" fontSize="7.5" opacity="0.85">DOCUMENT ACL</text>
            <text x="176" y="132" textAnchor="middle" fill={stroke} stroke="none" fontSize="7.5" opacity="0.85">TOOL PERMISSIONS</text>
            <text x="176" y="150" textAnchor="middle" fill={stroke} stroke="none" fontSize="7.5" opacity="0.85">CONFIRMATION</text>

            <line x1="224" y1="117" x2="254" y2="117" strokeWidth="1" />

            <rect x="254" y="42" width="96" height="68" strokeWidth="1.1" />
            <text x="302" y="72" textAnchor="middle" fill={stroke} stroke="none" fontSize="9.5">LLM CORE</text>
            <text x="302" y="88" textAnchor="middle" fill={stroke} stroke="none" fontSize="7.5" opacity="0.7">AGENT / TOOLS</text>

            <line x1="302" y1="110" x2="302" y2="132" strokeWidth="0.9" strokeDasharray="3 2" />
            <rect x="254" y="132" width="96" height="58" strokeWidth="1" strokeDasharray="4 2" />
            <text x="302" y="158" textAnchor="middle" fill={stroke} stroke="none" fontSize="9">RAG VECTOR</text>
            <text x="302" y="174" textAnchor="middle" fill={stroke} stroke="none" fontSize="7.5" opacity="0.7">ACL / SANDBOX</text>

            <line x1="350" y1="76" x2="378" y2="76" strokeWidth="1" />
            <rect x="378" y="42" width="74" height="148" strokeWidth="1.1" />
            <text x="415" y="112" textAnchor="middle" fill={stroke} stroke="none" fontSize="8.5">OUTPUT</text>
            <text x="415" y="128" textAnchor="middle" fill={stroke} stroke="none" fontSize="7.5" opacity="0.75">REVIEW</text>
          </g>
        )}

        {type === 'career' && (
          <g stroke={stroke} fill="none">
            {[0, 1, 2].map((i) => (
              <g key={i}>
                <rect x={38 + i * 94} y="48" width="80" height="132" strokeWidth={i === 1 ? '1.4' : '1'} fill={i === 1 ? '#f7f4ef' : 'none'} fillOpacity={i === 1 ? '0.07' : '0'} />
                <text x={78 + i * 94} y="74" textAnchor="middle" fill={stroke} stroke="none" fontSize="9">STEP 0{i + 1}</text>
                <line x1={48 + i * 94} y1="84" x2={108 + i * 94} y2="84" strokeWidth="0.6" opacity="0.5" />
                <text x={78 + i * 94} y="108" textAnchor="middle" fill={stroke} stroke="none" fontSize="7.5" opacity="0.8">
                  {i === 0 ? 'DESIGN' : i === 1 ? 'FASTAPI' : 'RELEASE'}
                </text>
                <text x={78 + i * 94} y="124" textAnchor="middle" fill={stroke} stroke="none" fontSize="7.5" opacity="0.8">
                  {i === 0 ? 'CONTRACT' : i === 1 ? 'TESTS' : 'CI + SBOM'}
                </text>
                <text x={78 + i * 94} y="164" textAnchor="middle" fill={stroke} stroke="none" fontSize="7" opacity="0.6">README.MD</text>
              </g>
            ))}

            <circle cx="388" cy="114" r="54" strokeWidth="0.8" strokeDasharray="3 3" opacity="0.6" />
            <circle cx="388" cy="114" r="32" strokeWidth="0.8" opacity="0.8" />
            <polygon points="388,68 426,104 410,152 362,146 352,98" strokeWidth="1.3" fill="#f7f4ef" fillOpacity="0.1" />
            <text x="388" y="188" textAnchor="middle" fill={stroke} stroke="none" fontSize="8.5" opacity="0.85">INTERVIEW</text>
          </g>
        )}

        <text x="16" y="220" fill={dim} stroke="none" fontSize="8" opacity="0.55">
          FIG. {code} // ARCHIVE SCHEMATIC
        </text>
      </svg>
    </div>
  );
}

// ============================================================================
// АКСОНОМЕТРИЧЕСКАЯ SVG-СХЕМА СТЕКА БЕЗОПАСНОСТИ (NEUTRA VDL SIGNATURE BLOCK)
// ============================================================================

function AxonometricStack({ selectedModuleId, onSelectModule, moduleStats }) {
  const layers = [
    { id: 5, code: '05', label: 'Портфолио и рынок', y: 42 },
    { id: 4, code: '04', label: 'ИИ · по желанию', y: 104 },
    { id: 3, code: '03', label: 'DevSecOps и CI/CD', y: 166 },
    { id: 2, code: '02', label: 'Разработка и AppSec', y: 228 },
    { id: 1, code: '01', label: 'Инженерный фундамент', y: 290 }
  ];

  const isAll = selectedModuleId === 0;

  return (
    <div className="w-full select-none">
      <svg
        viewBox="0 0 560 390"
        className="w-full h-auto block"
        role="img"
        aria-label="Аксонометрическая схема 5 уровней обучения AppSec и AI Security"
      >
        <line x1="210" y1="20" x2="210" y2="368" stroke="#120902" strokeWidth="0.6" strokeDasharray="2 4" opacity="0.35" />
        <line x1="80" y1="78" x2="80" y2="335" stroke="#120902" strokeWidth="0.5" strokeDasharray="2 4" opacity="0.2" />
        <line x1="340" y1="78" x2="340" y2="335" stroke="#120902" strokeWidth="0.5" strokeDasharray="2 4" opacity="0.2" />

        {layers.map((layer) => {
          const isActive = isAll || selectedModuleId === layer.id;
          const isFocused = selectedModuleId === layer.id;
          const stat = moduleStats[layer.id] || { percent: 0 };
          const strokeColor = isActive ? '#120902' : '#cfc7bc';
          const strokeW = isFocused ? 1.6 : isActive ? 1.1 : 0.85;
          const fillTop = isFocused ? '#e3ddd5' : '#f7f4ef';
          const fillOpacity = isActive ? 0.94 : 0.5;

          const cx = 210;
          const topY = layer.y;
          const rx = 130;
          const ry = 36;
          const depth = 11;

          const pTop = `${cx},${topY}`;
          const pRight = `${cx + rx},${topY + ry}`;
          const pBottom = `${cx},${topY + ry * 2}`;
          const pLeft = `${cx - rx},${topY + ry}`;

          const pRightD = `${cx + rx},${topY + ry + depth}`;
          const pBottomD = `${cx},${topY + ry * 2 + depth}`;
          const pLeftD = `${cx - rx},${topY + ry + depth}`;

          return (
            <g
              key={layer.id}
              onClick={() => onSelectModule(selectedModuleId === layer.id ? 0 : layer.id)}
              className="cursor-pointer transition-opacity duration-200"
              style={{ opacity: isActive ? 1 : 0.42 }}
            >
              <polygon
                points={`${pLeft} ${pBottom} ${pBottomD} ${pLeftD}`}
                fill={isFocused ? '#120902' : '#f7f4ef'}
                stroke={strokeColor}
                strokeWidth={strokeW}
              />
              <polygon
                points={`${pBottom} ${pRight} ${pRightD} ${pBottomD}`}
                fill={isFocused ? '#120902' : '#e3ddd5'}
                fillOpacity={isFocused ? 0.85 : 0.6}
                stroke={strokeColor}
                strokeWidth={strokeW}
              />
              <polygon
                points={`${pTop} ${pRight} ${pBottom} ${pLeft}`}
                fill={fillTop}
                fillOpacity={fillOpacity}
                stroke={strokeColor}
                strokeWidth={strokeW}
              />

              <line
                x1={cx - rx * 0.5}
                y1={topY + ry * 0.5}
                x2={cx + rx * 0.5}
                y2={topY + ry * 1.5}
                stroke={strokeColor}
                strokeWidth="0.6"
                opacity="0.45"
              />
              <line
                x1={cx + rx * 0.5}
                y1={topY + ry * 0.5}
                x2={cx - rx * 0.5}
                y2={topY + ry * 1.5}
                stroke={strokeColor}
                strokeWidth="0.6"
                opacity="0.45"
              />

              <line
                x1={cx + rx}
                y1={topY + ry}
                x2={392}
                y2={topY + ry}
                stroke={strokeColor}
                strokeWidth={isFocused ? 1.2 : 0.8}
              />

              <circle
                cx={404}
                cy={topY + ry}
                r="11"
                fill={isFocused ? '#120902' : '#f7f4ef'}
                stroke={strokeColor}
                strokeWidth="1"
              />
              <text
                x={404}
                y={topY + ry + 3.5}
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="500"
                fill={isFocused ? '#f7f4ef' : strokeColor}
                style={{ letterSpacing: '-0.02em' }}
              >
                {layer.code}
              </text>

              <text
                x={424}
                y={topY + ry - 1}
                fontSize="11.5"
                fontWeight={isFocused ? '500' : '400'}
                fill={isActive ? '#120902' : '#8f877d'}
                style={{ letterSpacing: '-0.02em' }}
              >
                {layer.label}
              </text>
              <text
                x={424}
                y={topY + ry + 12}
                fontSize="10"
                fontWeight="400"
                fill={isActive ? '#120902' : '#a8a095'}
                style={{ letterSpacing: '-0.02em' }}
              >
                {stat.percent}% завершено
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

// ============================================================================
// ОСНОВНОЙ КОМПОНЕНТ ПРИЛОЖЕНИЯ
// ============================================================================

export default function App() {
  // Установка фавикона и заголовка вкладки браузера
  useEffect(() => {
    document.title = 'VDL / AppSec — Подготовка к Junior AppSec';
    let iconLink = document.querySelector("link[rel*='icon']");
    if (!iconLink) {
      iconLink = document.createElement('link');
      iconLink.rel = 'icon';
      document.head.appendChild(iconLink);
    }
    iconLink.type = 'image/svg+xml';
    iconLink.href = FAVICON_DATA_URI;
  }, []);

  // Начальное чтение локального состояния
  const readInitialLocal = () => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error('Ошибка чтения localStorage:', e);
    }
    return {};
  };

  const initialLocal = useMemo(() => readInitialLocal(), []);

  const [completedTasks, setCompletedTasks] = useState(initialLocal.completedTasks || {});
  const [notes, setNotes] = useState(initialLocal.notes || {});
  const [selectedWeekId, setSelectedWeekId] = useState(initialLocal.selectedWeekId || 1);
  const [localUpdatedAt, setLocalUpdatedAt] = useState(initialLocal.updatedAt || '');

  // Конфигурация облачной синхронизации (хранится отдельно, не попадает в JSON-бэкап)
  const [syncConfig, setSyncConfig] = useState(() => {
    try {
      const saved = localStorage.getItem(SYNC_CONFIG_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error('Ошибка чтения настроек синхронизации:', e);
    }
    return { token: '', gistId: '' };
  });

  const [tokenInput, setTokenInput] = useState(() => syncConfig.token || '');
  const [gistIdInput, setGistIdInput] = useState(() => syncConfig.gistId || '');
  const [syncState, setSyncState] = useState(() => (syncConfig.token && syncConfig.gistId ? 'synced' : 'offline'));
  // 'offline' | 'syncing' | 'synced' | 'error'
  const [syncMessage, setSyncMessage] = useState('');
  const [lastSyncedAt, setLastSyncedAt] = useState('');

  // Флаги для предотвращения циклов авто-пуша сразу после загрузки из облака
  const skipNextAutoPushRef = useRef(true);
  const isInitialMountRef = useRef(true);

  // UI-состояния
  const [activeView, setActiveView] = useState('roadmap');
  const [selectedModuleId, setSelectedModuleId] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [isIndexOpen, setIsIndexOpen] = useState(false);
  const [isBackupModalOpen, setIsBackupModalOpen] = useState(false);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [noteSavedBadge, setNoteSavedBadge] = useState(false);
  const [importStatus, setImportStatus] = useState('');
  const [archiveDirectionFilter, setArchiveDirectionFilter] = useState(0);
  const [archiveTopicFilter, setArchiveTopicFilter] = useState('all');
  const [archiveLangFilter, setArchiveLangFilter] = useState('all');
  const [archiveSearch, setArchiveSearch] = useState('');
  const fileInputRef = useRef(null);

  const buildPayload = useCallback(
    (timestamp) => ({
      app: 'VDL-AppSec-Roadmap',
      version: 1,
      updatedAt: timestamp || new Date().toISOString(),
      completedTasks,
      notes,
      selectedWeekId
    }),
    [completedTasks, notes, selectedWeekId]
  );

  // Сохранение локального прогресса при изменении
  useEffect(() => {
    if (isInitialMountRef.current) {
      isInitialMountRef.current = false;
      return;
    }
    const nowIso = new Date().toISOString();
    setLocalUpdatedAt(nowIso);
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          completedTasks,
          notes,
          selectedWeekId,
          updatedAt: nowIso
        })
      );
    } catch (e) {
      console.error('Ошибка сохранения в localStorage:', e);
    }
  }, [completedTasks, notes, selectedWeekId]);

  // Сохранение конфигурации синхронизации
  useEffect(() => {
    try {
      if (syncConfig.token && syncConfig.gistId) {
        localStorage.setItem(SYNC_CONFIG_KEY, JSON.stringify(syncConfig));
      } else {
        localStorage.removeItem(SYNC_CONFIG_KEY);
      }
    } catch (e) {
      console.error('Ошибка сохранения настроек синхронизации:', e);
    }
  }, [syncConfig]);

  // Автозагрузка свежих данных из Gist при открытии сайта
  useEffect(() => {
    if (!syncConfig.token || !syncConfig.gistId) return;
    let cancelled = false;

    const pullOnBoot = async () => {
      setSyncState('syncing');
      try {
        const { data } = await readRoadmapFromGist(syncConfig.token, syncConfig.gistId);
        if (cancelled) return;

        const remoteTime = data.updatedAt ? Date.parse(data.updatedAt) : 0;
        const localTime = localUpdatedAt ? Date.parse(localUpdatedAt) : 0;
        const localHasAny = Object.values(completedTasks).some(Boolean) || Object.values(notes).some((n) => n && n.trim());

        if (!localHasAny || remoteTime > localTime) {
          skipNextAutoPushRef.current = true;
          setCompletedTasks(data.completedTasks || {});
          setNotes(data.notes || {});
          if (data.selectedWeekId) setSelectedWeekId(data.selectedWeekId);
          setLocalUpdatedAt(data.updatedAt || new Date().toISOString());
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
          } catch {}
        }

        setSyncState('synced');
        setLastSyncedAt(new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }));
      } catch (err) {
        if (!cancelled) {
          setSyncState('error');
          setSyncMessage(`Не удалось загрузить данные при старте: ${err.message}`);
        }
      }
    };

    pullOnBoot();
    return () => {
      cancelled = true;
    };
    // Запускается только при загрузке страницы с уже подключенным Gist
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Автоматическая отправка в GitHub Gist с задержкой (debounce 1.2 сек)
  useEffect(() => {
    if (!syncConfig.token || !syncConfig.gistId) return;
    if (skipNextAutoPushRef.current) {
      skipNextAutoPushRef.current = false;
      return;
    }

    const timer = setTimeout(async () => {
      setSyncState('syncing');
      try {
        const payload = buildPayload(localUpdatedAt || new Date().toISOString());
        await updateRoadmapGist(syncConfig.token, syncConfig.gistId, payload);
        setSyncState('synced');
        setLastSyncedAt(new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }));
      } catch (err) {
        setSyncState('error');
        setSyncMessage(`Ошибка автосохранения в облако: ${err.message}`);
      }
    }, 1200);

    return () => clearTimeout(timer);
  }, [completedTasks, notes, selectedWeekId, localUpdatedAt, syncConfig.token, syncConfig.gistId, buildPayload]);

  // Закрытие оверлеев по Escape
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsIndexOpen(false);
        setIsBackupModalOpen(false);
        setIsResetModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Подключение / поиск / создание секретного GitHub Gist
  const handleConnectGist = async () => {
    const cleanToken = tokenInput.trim();
    const cleanGistId = gistIdInput.trim();

    if (!cleanToken) {
      setSyncMessage('Введите GitHub Personal Access Token (с правом gist).');
      return;
    }

    setSyncState('syncing');
    setSyncMessage('Подключаемся к GitHub API...');

    try {
      let targetGistId = cleanGistId;

      if (!targetGistId) {
        const existing = await findExistingRoadmapGist(cleanToken);
        if (existing) {
          targetGistId = existing.id;
        }
      }

      if (targetGistId) {
        const { data } = await readRoadmapFromGist(cleanToken, targetGistId);
        const localHasAny = Object.values(completedTasks).some(Boolean) || Object.values(notes).some((n) => n && n.trim());
        const remoteHasAny =
          Object.values(data.completedTasks || {}).some(Boolean) ||
          Object.values(data.notes || {}).some((n) => n && n.trim());
        const remoteTime = data.updatedAt ? Date.parse(data.updatedAt) : 0;
        const localTime = localUpdatedAt ? Date.parse(localUpdatedAt) : 0;

        setSyncConfig({ token: cleanToken, gistId: targetGistId });
        setGistIdInput(targetGistId);

        if (remoteHasAny && (!localHasAny || remoteTime >= localTime)) {
          skipNextAutoPushRef.current = true;
          setCompletedTasks(data.completedTasks || {});
          setNotes(data.notes || {});
          if (data.selectedWeekId) setSelectedWeekId(data.selectedWeekId);
          setLocalUpdatedAt(data.updatedAt || new Date().toISOString());
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
          } catch {}
          setSyncMessage(`Подключен существующий Gist (${targetGistId}). Прогресс загружен на это устройство.`);
        } else {
          const payload = buildPayload(new Date().toISOString());
          await updateRoadmapGist(cleanToken, targetGistId, payload);
          setSyncMessage(`Подключен Gist (${targetGistId}). Локальный прогресс отправлен в облако.`);
        }
      } else {
        const payload = buildPayload(new Date().toISOString());
        const newId = await createRoadmapGist(cleanToken, payload);
        setSyncConfig({ token: cleanToken, gistId: newId });
        setGistIdInput(newId);
        setSyncMessage(`Создан секретный Gist (${newId}). Теперь прогресс синхронизируется автоматически.`);
      }

      setSyncState('synced');
      setLastSyncedAt(new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }));
    } catch (err) {
      setSyncState('error');
      setSyncMessage(`Ошибка подключения: ${err.message}`);
    }
  };

  // Ручная выгрузка в облако
  const handleForcePush = async () => {
    if (!syncConfig.token || !syncConfig.gistId) return;
    setSyncState('syncing');
    setSyncMessage('Отправка локального прогресса в GitHub Gist...');
    try {
      const payload = buildPayload(new Date().toISOString());
      await updateRoadmapGist(syncConfig.token, syncConfig.gistId, payload);
      setSyncState('synced');
      setLastSyncedAt(new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }));
      setSyncMessage('Текущий прогресс успешно сохранен в облако.');
    } catch (err) {
      setSyncState('error');
      setSyncMessage(`Ошибка отправки: ${err.message}`);
    }
  };

  // Ручная загрузка из облака
  const handleForcePull = async () => {
    if (!syncConfig.token || !syncConfig.gistId) return;
    setSyncState('syncing');
    setSyncMessage('Загрузка прогресса из GitHub Gist...');
    try {
      const { data } = await readRoadmapFromGist(syncConfig.token, syncConfig.gistId);
      skipNextAutoPushRef.current = true;
      setCompletedTasks(data.completedTasks || {});
      setNotes(data.notes || {});
      if (data.selectedWeekId) setSelectedWeekId(data.selectedWeekId);
      setLocalUpdatedAt(data.updatedAt || new Date().toISOString());
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      } catch {}
      setSyncState('synced');
      setLastSyncedAt(new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }));
      setSyncMessage('Прогресс успешно загружен из облака.');
    } catch (err) {
      setSyncState('error');
      setSyncMessage(`Ошибка загрузки: ${err.message}`);
    }
  };

  // Отключение синхронизации на этом устройстве
  const handleDisconnectGist = () => {
    setSyncConfig({ token: '', gistId: '' });
    setTokenInput('');
    setGistIdInput('');
    setSyncState('offline');
    setLastSyncedAt('');
    setSyncMessage('Синхронизация отключена на этом устройстве. Локальные данные сохранены.');
  };


  const stats = useMemo(() => calculateProgress(completedTasks), [completedTasks])

  // Фильтрация списка недель для основного экрана
  const filteredWeeks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ROADMAP_WEEKS.filter((week) => {
      if (selectedModuleId !== 0 && week.moduleId !== selectedModuleId) {
        return false;
      }
      if (statusFilter !== 'all' && stats.weekStats[week.id]?.status !== statusFilter) {
        return false;
      }
      if (q) {
        const inTitle = week.title.toLowerCase().includes(q);
        const inGoal = [week.goal, week.lesson, week.result, week.question, week.answer, String(week.id)]
          .some(field => field.toLowerCase().includes(q));
        const inCode = week.code.toLowerCase().includes(q);
        const inTags = week.tags.some((t) => t.toLowerCase().includes(q));
        const inTasks = week.tasks.some((t) => t.text.toLowerCase().includes(q));
        const inResources = week.resources.some((r) => r.title.toLowerCase().includes(q));
        if (!inTitle && !inGoal && !inCode && !inTags && !inTasks && !inResources) {
          return false;
        }
      }
      return true;
    });
  }, [selectedModuleId, statusFilter, searchQuery, stats.weekStats]);

  const activeWeek = ROADMAP_WEEKS.find((w) => w.id === selectedWeekId) || ROADMAP_WEEKS[0];
  const activeModule = MODULES.find((m) => m.id === activeWeek.moduleId) || MODULES[0];

  // Сбор уникальных ресурсов для темного Архива
  const uniqueResources = useMemo(() => {
    const map = new Map();
    ROADMAP_WEEKS.forEach((week) => {
      week.resources.forEach((res) => {
        const key = res.url;
        if (!map.has(key)) {
          map.set(key, {
            ...res,
            description: week.tasks[res.tasks[0] - 1].text,
            topicId: week.topicId,
            topicIds: [week.topicId],
            illustration: week.illustration,
            moduleIds: [week.moduleId],
            primaryModuleId: week.moduleId,
            weeks: [{ id: week.id, code: week.code, title: week.title }]
          });
        } else {
          const existing = map.get(key);
          if (!existing.topicIds.includes(week.topicId)) existing.topicIds.push(week.topicId);
          if (!existing.moduleIds.includes(week.moduleId)) {
            existing.moduleIds.push(week.moduleId);
          }
          if (!existing.weeks.some((w) => w.id === week.id)) {
            existing.weeks.push({ id: week.id, code: week.code, title: week.title });
          }
        }
      });
    });
    return Array.from(map.values()).map((item, index) => ({
      ...item,
      code: `R.${String(index + 1).padStart(2, '0')}`
    }));
  }, []);

  const archiveCounts = useMemo(() => {
    const dirCounts = { 0: uniqueResources.length };
    MODULES.forEach((m) => {
      dirCounts[m.id] = uniqueResources.filter((r) => r.moduleIds.includes(m.id)).length;
    });

    const topicCounts = { all: uniqueResources.length };
    ARCHIVE_TOPICS.forEach((t) => {
      if (t.id !== 'all') {
        topicCounts[t.id] = uniqueResources.filter((r) => r.topicIds.includes(t.id)).length;
      }
    });

    return { dirCounts, topicCounts };
  }, [uniqueResources]);

  const filteredArchiveResources = useMemo(() => {
    const q = archiveSearch.trim().toLowerCase();
    return uniqueResources.filter((r) => {
      if (archiveDirectionFilter !== 0 && !r.moduleIds.includes(archiveDirectionFilter)) {
        return false;
      }
      if (archiveTopicFilter !== 'all' && !r.topicIds.includes(archiveTopicFilter)) {
        return false;
      }
      if (archiveLangFilter !== 'all' && r.lang !== archiveLangFilter) {
        return false;
      }
      if (q) {
        const topicLabel = ARCHIVE_TOPICS.filter(t => r.topicIds.includes(t.id)).map(t => t.label).join(' ').toLowerCase();
        const inTitle = r.title.toLowerCase().includes(q);
        const inUrl = r.url.toLowerCase().includes(q);
        const inDesc = r.description.toLowerCase().includes(q);
        const inTopic = topicLabel.includes(q);
        if (!inTitle && !inUrl && !inDesc && !inTopic) return false;
      }
      return true;
    });
  }, [uniqueResources, archiveDirectionFilter, archiveTopicFilter, archiveLangFilter, archiveSearch]);

  const hasActiveArchiveFilters =
    archiveDirectionFilter !== 0 ||
    archiveTopicFilter !== 'all' ||
    archiveLangFilter !== 'all' ||
    archiveSearch.trim() !== '';

  const resetArchiveFilters = () => {
    setArchiveDirectionFilter(0);
    setArchiveTopicFilter('all');
    setArchiveLangFilter('all');
    setArchiveSearch('');
  };

  // Обработчики действий
  const toggleTask = (taskId) => {
    setCompletedTasks((prev) => ({
      ...prev,
      [taskId]: !prev[taskId]
    }));
  };

  const toggleAllTasksInWeek = (week) => {
    const allDone = week.tasks.every((t) => completedTasks[t.id]);
    setCompletedTasks((prev) => {
      const next = { ...prev };
      week.tasks.forEach((t) => {
        next[t.id] = !allDone;
      });
      return next;
    });
  };

  const handleNoteChange = (weekId, value) => {
    setNotes((prev) => ({
      ...prev,
      [weekId]: value
    }));
    setNoteSavedBadge(true);
    setTimeout(() => setNoteSavedBadge(false), 1200);
  };

  const handleSelectModule = (modId) => {
    setSelectedModuleId(modId);
    if (modId !== 0) {
      const firstWeekOfMod = ROADMAP_WEEKS.find((w) => w.moduleId === modId);
      if (firstWeekOfMod) setSelectedWeekId(firstWeekOfMod.id);
    }
  };

  const lessonRef = useRef(null);
  const route = routeFor(activeWeek);
  const position = route.indexOf(activeWeek);
  const previous = route[position - 1];
  const next = route[position + 1];

  function openWeek(id, keepFilters = false) {
    const target = ROADMAP_WEEKS.find(week => week.id === id);
    if (!target) return;
    if (!keepFilters) {
      if (target.moduleId !== selectedModuleId) setSelectedModuleId(0);
      setSearchQuery('');
      setStatusFilter('all');
    }
    setSelectedWeekId(id);
    setActiveView('roadmap');
    setIsIndexOpen(false);
    requestAnimationFrame(() => {
      lessonRef.current?.focus({ preventScroll: true });
      lessonRef.current?.scrollIntoView({ block: 'start' });
    });
  }

  // Экспорт JSON
  const handleExportJson = () => {
    const payload = buildPayload(new Date().toISOString());
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'appsec-roadmap-backup.json';
    a.click();
    URL.revokeObjectURL(url);
    setImportStatus('Файл appsec-roadmap-backup.json успешно скачан.');
  };

  // Импорт JSON
  const handleImportJson = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target.result);
        if (typeof parsed !== 'object' || parsed === null || !parsed.completedTasks) {
          setImportStatus('Ошибка: неверная структура JSON-файла.');
          return;
        }
        setCompletedTasks(parsed.completedTasks || {});
        setNotes(parsed.notes || {});
        if (parsed.selectedWeekId) setSelectedWeekId(parsed.selectedWeekId);
        setImportStatus('Прогресс и заметки успешно восстановлены.');
      } catch {
        setImportStatus('Ошибка чтения JSON: проверьте формат файла.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Сброс прогресса
  const handleConfirmReset = () => {
    setCompletedTasks({});
    setNotes({});
    setSelectedWeekId(1);
    setSelectedModuleId(0);
    setIsResetModalOpen(false);
    setImportStatus('Весь прогресс сброшен.');
  };

  const isDarkPage = activeView === 'archive';
  const activeWeekStats = stats.weekStats[activeWeek.id];
  const allWeekTasksDone = activeWeek.tasks.every((t) => completedTasks[t.id]);
  const isCloudConnected = Boolean(syncConfig.token && syncConfig.gistId);

  const syncLabel =
    syncState === 'syncing'
      ? 'Синхр...'
      : syncState === 'synced'
      ? `Облако${lastSyncedAt ? ` (${lastSyncedAt})` : ''}`
      : syncState === 'error'
      ? 'Ошибка синхр.'
      : 'Синхронизация';

  return (
    <div
      className="min-h-screen w-full transition-colors duration-200"
      style={{
        backgroundColor: isDarkPage ? '#1e1e1e' : '#f7f4ef',
        color: isDarkPage ? '#f7f4ef' : '#120902',
        fontFamily: "'Helvetica Neue', 'Inter', Arial, sans-serif"
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700&display=swap');
        * {
          box-sizing: border-box;
          border-radius: 0px;
          box-shadow: none !important;
        }
        .vdl-round-pin {
          border-radius: 9999px !important;
        }
        .vdl-invert-hover {
          transition: background-color 120ms ease, color 120ms ease;
        }
        .vdl-invert-hover:hover {
          background-color: #f7f4ef !important;
          color: #1e1e1e !important;
        }
        .vdl-invert-hover-light {
          transition: background-color 120ms ease, color 120ms ease;
        }
        .vdl-invert-hover-light:hover {
          background-color: #120902 !important;
          color: #f7f4ef !important;
        }
        ::selection {
          background: #120902;
          color: #f7f4ef;
        }
      `}</style>

      {/* ====================================================================
          ВЕРХНЯЯ ПАНЕЛЬ НАВИГАЦИИ (TOP NAVIGATION BAR)
      ==================================================================== */}
      <header
        className="w-full px-[3.2vw] pt-5 pb-4 flex flex-wrap items-center justify-between gap-4"
        style={{ color: isDarkPage ? '#f7f4ef' : '#000000' }}
      >
        <button
          onClick={() => {
            setActiveView('roadmap');
            setSelectedModuleId(0);
          }}
          className="text-[18px] sm:text-[20px] font-medium tracking-[-0.02em] leading-[1.1] cursor-pointer text-left"
        >
          VDL / APPSEC
        </button>

        <nav className="order-last w-full justify-between sm:order-none sm:w-auto flex items-center gap-2 sm:gap-8 text-[13px] sm:text-[18px] font-medium tracking-[-0.02em]">
          <button
            onClick={() => setActiveView('roadmap')}
            className="cursor-pointer pb-0.5"
            style={{
              borderBottom: activeView === 'roadmap' ? `1px solid ${isDarkPage ? '#f7f4ef' : '#000000'}` : '1px solid transparent'
            }}
          >
            Обзор и план
          </button>
          <button
            onClick={() => setActiveView('archive')}
            className="cursor-pointer pb-0.5"
            style={{
              borderBottom: activeView === 'archive' ? `1px solid ${isDarkPage ? '#f7f4ef' : '#000000'}` : '1px solid transparent'
            }}
          >
            Архив ресурсов
          </button>
          <button
            onClick={() => {
              setImportStatus('');
              setIsBackupModalOpen(true);
            }}
            className="cursor-pointer pb-0.5 flex items-center gap-2"
            style={{ borderBottom: '1px solid transparent' }}
          >
            <span>{syncLabel}</span>
            <span
              className="inline-block w-2 h-2 vdl-round-pin border"
              style={{
                borderColor: isDarkPage ? '#f7f4ef' : '#120902',
                backgroundColor: isCloudConnected && syncState !== 'error'
                  ? isDarkPage ? '#f7f4ef' : '#120902'
                  : 'transparent'
              }}
              aria-hidden="true"
              title={isCloudConnected ? 'Синхронизация через GitHub Gist активна' : 'Только локальное сохранение'}
            />
          </button>
        </nav>

        <div className="flex items-center gap-5">
          <div className="text-[15px] sm:text-[18px] font-medium tracking-[-0.02em] tabular-nums">
            {stats.overallPercent}%
          </div>
          <button
            onClick={() => setIsIndexOpen(true)}
            aria-label="Открыть оглавление (28 недель)"
            title="Содержание - 28 недель"
            className="w-8 h-7 flex flex-col justify-center gap-[7px] cursor-pointer py-1"
          >
            <span
              className="block w-full h-[1.5px]"
              style={{ backgroundColor: isDarkPage ? '#f7f4ef' : '#000000' }}
            />
            <span
              className="block w-full h-[1.5px]"
              style={{ backgroundColor: isDarkPage ? '#f7f4ef' : '#000000' }}
            />
          </button>
        </div>
      </header>

      {/* ====================================================================
          ОСНОВНОЙ ЭКРАН: ОБЗОР И ПЛАН (DRAFTING BONE #f7f4ef)
      ==================================================================== */}
      {activeView === 'roadmap' && (
        <main className="w-full px-[3.2vw] pb-16">
          <section className="pt-10 sm:pt-20 pb-6 border-b border-[#120902]">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-[22px]">
              {['Курс', 'Junior', 'AppSec', '/ 01–05'].map((word) => (
                <div
                  key={word}
                  className="font-medium text-[#120902] leading-[0.85] tracking-[-0.05em]"
                  style={{ fontSize: 'clamp(2.2rem, 4.4vw, 4.6rem)' }}
                >
                  {word}
                </div>
              ))}
            </div>
          </section>

          <Start week={activeWeek} stats={stats} completed={completedTasks} onOpen={openWeek} />

          <section className="py-10 border-b border-[#120902]">
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-[22px] items-start">
              <div className="flex flex-col justify-between h-full">
                <div className="space-y-4 text-[16px] sm:text-[17.5px] font-medium leading-[1.25] tracking-[-0.03em] text-[#120902]">
                  <div className="grid grid-cols-[26px_1fr] items-baseline">
                    <span>P.</span>
                    <div>
                      <div>Основной курс · {stats.overallPercent}%</div>
                      <div className="text-[13px] font-normal tracking-[-0.02em] opacity-75">
                        Доля выполненных заданий
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-[26px_1fr] items-baseline">
                    <span>H.</span>
                    <div>
                      <div>
                        {stats.doneHours} из {stats.totalHours} ч
                      </div>
                      <div className="text-[13px] font-normal tracking-[-0.02em] opacity-75">
                        Плановое время закрытых задач
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-[26px_1fr] items-baseline">
                    <span>W.</span>
                    <div>
                      <div>{stats.completedWeeksCount} из {CORE.length} недель</div>
                      <div className="text-[13px] font-normal tracking-[-0.02em] opacity-75">
                        Полностью закрытые недели
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-[26px_1fr] items-baseline">
                    <span>T.</span>
                    <div>
                      <div>
                        {stats.doneTasks} из {stats.totalTasks} задач
                      </div>
                      <div className="text-[13px] font-normal tracking-[-0.02em] opacity-75">
                        Без факультатива по ИИ
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-8">
                  <div className="flex justify-between text-[12px] tracking-[-0.02em] mb-1.5">
                    <span>ОСНОВНОЙ КУРС</span>
                    <span className="tabular-nums">{stats.overallPercent}%</span>
                  </div>
                  <div className="w-full h-[4px] bg-[#e3ddd5]">
                    <div
                      className="h-full bg-[#120902] transition-all duration-300"
                      style={{ width: `${stats.overallPercent}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="lg:col-span-2 flex flex-col justify-center">
                <div className="text-[12px] tracking-[-0.02em] uppercase mb-2 opacity-75">
                  Аксонометрия стека - кликните по уровню для фильтрации
                </div>
                <AxonometricStack
                  selectedModuleId={selectedModuleId}
                  onSelectModule={handleSelectModule}
                  moduleStats={stats.moduleStats}
                />
              </div>

              <div className="w-full">
                <div className="text-[12px] tracking-[-0.02em] uppercase mb-2 opacity-75">
                  Модули программы
                </div>
                <div className="border-t border-[#120902]">
                  <button
                    onClick={() => setSelectedModuleId(0)}
                    className={`w-full py-2.5 px-2 border-b border-[#120902] flex items-center justify-between text-left text-[15px] tracking-[-0.02em] cursor-pointer vdl-invert-hover-light ${
                      selectedModuleId === 0 ? 'bg-[#120902] text-[#f7f4ef] font-medium' : 'text-[#120902] font-normal'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <span className="tabular-nums">00</span>
                      <span>Все 28 недель</span>
                    </span>
                    <span className="tabular-nums">{stats.fullPercent}%</span>
                  </button>

                  {MODULES.map((mod) => {
                    const isSelected = selectedModuleId === mod.id;
                    const ms = stats.moduleStats[mod.id];
                    return (
                      <button
                        key={mod.id}
                        onClick={() => handleSelectModule(mod.id)}
                        className={`w-full py-2.5 px-2 border-b border-[#120902] flex items-center justify-between text-left text-[15px] tracking-[-0.02em] cursor-pointer vdl-invert-hover-light ${
                          isSelected ? 'bg-[#120902] text-[#f7f4ef] font-medium' : 'text-[#120902] font-normal'
                        }`}
                      >
                        <span className="flex items-center gap-3 min-w-0 pr-2">
                          <span className="tabular-nums shrink-0">{mod.code}</span>
                          <span className="truncate">{mod.shortName}</span>
                        </span>
                        <span className="tabular-nums shrink-0">{ms.percent}%</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          <section className="py-5 border-b border-[#120902] flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="w-full md:w-[340px]">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Искать недели" placeholder="Поиск по темам и заданиям"
                className="w-full bg-transparent border-b border-[#120902] py-1.5 text-[14px] text-[#120902] placeholder:text-[#120902]/45 focus:outline-none tracking-[-0.02em]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[13px] tracking-[-0.02em]">
              {[
                { key: 'all', label: 'Все' },
                { key: 'todo', label: 'Не начато' },
                { key: 'in_progress', label: 'В процессе' },
                { key: 'done', label: 'Завершено' }
              ].map((st) => {
                const active = statusFilter === st.key;
                return (
                  <button
                    key={st.key}
                    onClick={() => setStatusFilter(st.key)}
                    className={`px-3 py-1 border border-[#120902] cursor-pointer vdl-invert-hover-light ${
                      active ? 'bg-[#120902] text-[#f7f4ef] font-medium' : 'bg-transparent text-[#120902]'
                    }`}
                  >
                    {st.label}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="pt-8 grid grid-cols-1 lg:grid-cols-4 gap-[22px] items-start">
            <aside className="lg:col-span-1 border-t border-[#120902]">
              <div className="py-2 flex items-center justify-between text-[12px] uppercase tracking-[-0.02em] border-b border-[#120902] opacity-75">
                <span>Недели · 23–26 по желанию</span>
                <span className="tabular-nums">{filteredWeeks.length} из 28</span>
              </div>

              {filteredWeeks.length === 0 ? (
                <div className="py-6 text-[14px] tracking-[-0.02em] opacity-70">
                  По текущему фильтру недели не найдены.
                </div>
              ) : (
                <div className="max-h-56 lg:max-h-[780px] overflow-y-auto">
                  {filteredWeeks.map((week) => {
                    const ws = stats.weekStats[week.id];
                    const isSelected = week.id === activeWeek.id;
                    return (
                      <button
                        key={week.id}
                        title={week.title}
                        aria-current={isSelected ? 'step' : undefined}
                        onClick={() => openWeek(week.id, true)}
                        className={`w-full py-2.5 px-2 border-b border-[#120902] grid grid-cols-[36px_1fr_34px] items-baseline gap-2 text-left cursor-pointer vdl-invert-hover-light ${
                          isSelected ? 'bg-[#120902] text-[#f7f4ef] font-medium' : 'text-[#120902] font-normal'
                        }`}
                      >
                        <span className="text-[13px] tabular-nums tracking-[-0.02em]">{String(week.id).padStart(2, '0')}</span>
                        <span className="text-[14px] leading-[1.2] tracking-[-0.02em] truncate">
                          {week.title}
                        </span>
                        <span className="text-[12px] tabular-nums text-right opacity-80">
                          {ws.done}/{ws.total}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </aside>

            <article ref={lessonRef} tabIndex={-1} className="lg:col-span-3 min-w-0 scroll-mt-5 outline-none [overflow-wrap:anywhere]">
              <div className="pb-5 border-b border-[#120902] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <div className="text-[13px] uppercase tracking-[-0.02em] mb-2 opacity-75">
                    Модуль {activeModule.code} - {activeModule.name}
                  </div>
                  <h1
                    className="font-medium text-[#120902] leading-[0.98] tracking-[-0.04em]"
                    style={{ fontSize: 'clamp(1.75rem, 3.2vw, 3rem)' }}
                  >
                    {activeWeek.code} / Неделя {activeWeek.id} - {activeWeek.title}
                  </h1>
                </div>

                <div className="flex items-center gap-2 shrink-0 text-[13px] tracking-[-0.02em]">
                  <button
                    onClick={() => openWeek(previous.id)}
                    disabled={!previous}
                    className="px-3 py-1.5 border border-[#120902] cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed vdl-invert-hover-light"
                  >
                    ← {previous ? 'Нед. ' + previous.id : 'Назад'}
                  </button>
                  <button
                    onClick={() => openWeek(next.id)}
                    disabled={!next}
                    className="px-3 py-1.5 border border-[#120902] cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed vdl-invert-hover-light"
                  >
                    {next ? 'Нед. ' + next.id : 'Конец'} →
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 border-b border-[#120902]">
                <div className="py-4 md:pr-5 md:border-r border-b md:border-b-0 border-[#120902]">
                  <div className="text-[12px] uppercase tracking-[-0.02em] opacity-65 mb-1">
                    Цель недели
                  </div>
                  <p className="text-[15px] leading-[1.35] tracking-[-0.02em] text-[#120902]">
                    {activeWeek.goal}
                  </p>
                </div>

                <div className="py-4 md:px-5 md:border-r border-b md:border-b-0 border-[#120902]">
                  <div className="text-[12px] uppercase tracking-[-0.02em] opacity-65 mb-1">
                    Рекомендуемое время
                  </div>
                  <div className="text-[16px] font-medium tracking-[-0.02em]">
                    {activeWeek.hoursTotal} ч - {activeWeek.hoursTheory} ч теория / {activeWeek.hoursPractice} ч практика
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {activeWeek.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 border border-[#120902] text-[12px] tracking-[-0.02em]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="py-4 md:pl-5 flex flex-col justify-between">
                  <div>
                    <div className="text-[12px] uppercase tracking-[-0.02em] opacity-65 mb-1">
                      Прогресс недели
                    </div>
                    <div className="text-[16px] font-medium tracking-[-0.02em] tabular-nums">
                      {activeWeekStats.percent}% - {activeWeekStats.done} из {activeWeekStats.total} задач
                    </div>
                  </div>
                  <div className="w-full h-[4px] bg-[#e3ddd5] mt-3">
                    <div
                      className="h-full bg-[#120902] transition-all duration-200"
                      style={{ width: `${activeWeekStats.percent}%` }}
                    />
                  </div>
                </div>
              </div>

              <Lesson key={activeWeek.id} week={activeWeek} />

              {/* APPENDIX SECTION BAR 1: ЗАДАЧИ И НАВЫКИ НЕДЕЛИ */}
              <div className="mt-8">
                <div className="w-full bg-[#120902] text-[#f7f4ef] px-4 py-2.5 flex items-center justify-between gap-4">
                  <h2 className="text-[16px] sm:text-[18px] font-bold tracking-[-0.02em] uppercase">
                    Задачи и навыки недели
                  </h2>
                  <button
                    onClick={() => toggleAllTasksInWeek(activeWeek)}
                    className="text-[12px] sm:text-[13px] font-normal tracking-[-0.02em] underline underline-offset-4 cursor-pointer"
                  >
                    {allWeekTasksDone ? 'Сбросить все' : 'Отметить все'}
                  </button>
                </div>

                <div>
                  {activeWeek.tasks.map((task, idx) => {
                    const checked = !!completedTasks[task.id];
                    const taskResources = resourcesForTask(activeWeek, idx);
                    return (
                      <div
                        key={task.id}
                        className="py-3.5 px-2 border-b border-[#120902] hover:bg-[#e3ddd5]/35 transition-colors"
                      >
                        <div className="flex items-start justify-between gap-4">
                          <label className="flex items-start gap-3.5 cursor-pointer flex-1 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleTask(task.id)}
                              className="sr-only peer"
                            />
                            <span
                              className={`peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 mt-0.5 w-[18px] h-[18px] shrink-0 border border-[#120902] flex items-center justify-center ${
                                checked ? 'bg-[#120902] text-[#f7f4ef]' : 'bg-transparent'
                              }`}
                            >
                              {checked && (
                                <svg width="11" height="9" viewBox="0 0 11 9" fill="none">
                                  <path
                                    d="M1 4.5L4 7.5L10 1.5"
                                    stroke="#f7f4ef"
                                    strokeWidth="1.6"
                                    strokeLinecap="square"
                                  />
                                </svg>
                              )}
                            </span>
                            <span
                              className={`text-[15px] sm:text-[16px] leading-[1.35] tracking-[-0.02em] ${
                                checked ? 'line-through opacity-55' : 'text-[#120902]'
                              }`}
                            >
                              <span className="opacity-50 mr-2 tabular-nums">0{idx + 1}</span>
                              {task.text}
                            </span>
                          </label>
                          <span className="text-[13px] font-medium tabular-nums shrink-0 opacity-75">
                            {task.hours} ч
                          </span>
                        </div>

                        {taskResources.length > 0 && (
                          <div className="mt-2.5 pl-[32px] flex flex-wrap items-center gap-1.5">
                            <span className="text-[11px] uppercase tracking-[-0.02em] opacity-55 mr-1">
                              Материалы:
                            </span>
                            {taskResources.map((res, rIdx) => (
                              <a
                                key={`${task.id}-res-${rIdx}`}
                                href={res.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-2 py-0.5 border border-[#120902]/45 text-[12px] leading-[1.2] tracking-[-0.02em] text-[#120902] vdl-invert-hover-light"
                              >
                                <span>{res.title}</span>
                                <span className="opacity-65">[{res.lang}]</span>
                                <span aria-hidden="true">↗</span>
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <Checkpoint key={'check-' + activeWeek.id} week={activeWeek} onOpen={openWeek} />

              {/* APPENDIX SECTION BAR 2: ИСТОЧНИКИ ДЛЯ ИЗУЧЕНИЯ */}
              <div className="mt-8">
                <div className="w-full bg-[#120902] text-[#f7f4ef] px-4 py-2.5">
                  <h2 className="text-[16px] sm:text-[18px] font-bold tracking-[-0.02em] uppercase">
                    Источники для изучения
                  </h2>
                </div>

                <div>
                  {activeWeek.resources.map((res, idx) => (
                    <a
                      key={`${res.url}-${idx}`}
                      href={res.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-3.5 px-2 border-b border-[#120902] flex items-center justify-between gap-4 vdl-invert-hover-light"
                    >
                      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 min-w-0">
                        <span className="text-[13px] tabular-nums opacity-65">0{idx + 1}</span>
                        <span className="text-[15px] sm:text-[17px] font-normal tracking-[-0.02em]">
                          {res.title}
                        </span>
                        <span className="text-[12px] tracking-[-0.02em] opacity-75">
                          [{res.lang}]
                        </span>
                      </div>
                      <span className="text-[18px] shrink-0 leading-none">↗</span>
                    </a>
                  ))}
                </div>
              </div>

              {/* APPENDIX SECTION BAR 3: ЗАМЕТКИ ПО НЕДЕЛЕ */}
              <div className="mt-8">
                <div className="w-full bg-[#120902] text-[#f7f4ef] px-4 py-2.5 flex items-center justify-between">
                  <h2 className="text-[16px] sm:text-[18px] font-bold tracking-[-0.02em] uppercase">
                    Заметки по неделе
                  </h2>
                  <span className="text-[12px] font-normal tracking-[-0.02em] opacity-85">
                    {noteSavedBadge
                      ? 'Сохранено'
                      : isCloudConnected
                      ? 'Автосохранение + Облако'
                      : 'Автосохранение'}
                  </span>
                </div>
                <textarea
                  aria-label="Заметки по неделе"
                  rows={5}
                  value={notes[activeWeek.id] || ''}
                  onChange={(e) => handleNoteChange(activeWeek.id, e.target.value)}
                  placeholder="Что получилось? Где результат? Что осталось непонятным? Не записывай секреты и личные данные."
                  className="w-full p-4 bg-[#e3ddd5]/40 border-x border-b border-[#120902] text-[15px] leading-[1.45] tracking-[-0.02em] text-[#120902] placeholder:text-[#120902]/45 focus:outline-none resize-y"
                />
              </div>
              <div className="mt-5 flex flex-wrap gap-3 text-sm">
                {next && <button className="bg-[#120902] text-white px-4 py-3 cursor-pointer" onClick={() => openWeek(next.id)}>Далее · Неделя {next.id} →</button>}
                {activeWeek.id === 22 && <button className="border px-4 py-3 cursor-pointer" onClick={() => openWeek(OPTIONAL[0].id)}>Факультатив · ИИ</button>}
                {activeWeek.optional && <button className="border px-4 py-3 cursor-pointer" onClick={() => openWeek(27)}>К портфолио →</button>}
                <button className="border px-4 py-3 cursor-pointer" onClick={() => setIsIndexOpen(true)}>К оглавлению</button>
              </div>
            </article>
          </section>
        </main>
      )}

      {/* ====================================================================
          ТЕМНЫЙ РАЗДЕЛ: АРХИВ РЕСУРСОВ (CONTENTS CHARCOAL #1e1e1e)
      ==================================================================== */}
      {activeView === 'archive' && (
        <main className="w-full px-[3.2vw] pb-16 text-[#f7f4ef]">
          <section className="pt-10 sm:pt-16 pb-6 border-b border-[#f7f4ef]">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <div className="text-[13px] uppercase tracking-[-0.02em] opacity-70 mb-2">
                  Библиотека всех 28 недель - направления, темы и схемы
                </div>
                <h1
                  className="font-medium leading-[0.9] tracking-[-0.05em]"
                  style={{ fontSize: 'clamp(2.2rem, 4.6vw, 4.8rem)' }}
                >
                  Архив ресурсов
                </h1>
              </div>

              <div className="flex items-baseline gap-2 tabular-nums">
                <span
                  className="font-medium leading-none tracking-[-0.04em]"
                  style={{ fontSize: 'clamp(2.2rem, 4vw, 3.8rem)' }}
                >
                  {String(filteredArchiveResources.length).padStart(2, '0')}
                </span>
                <span className="text-[18px] opacity-55">
                  / {String(uniqueResources.length).padStart(2, '0')}
                </span>
              </div>
            </div>

            <div className="mt-7 pt-5 border-t border-[#f7f4ef]/35 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="w-full md:w-[420px]">
                <input
                  type="text"
                  value={archiveSearch}
                  onChange={(e) => setArchiveSearch(e.target.value)}
                  placeholder="Поиск по названию, домену или теме (ASVS, Docker, LLM)..."
                  className="w-full bg-transparent border-b border-[#f7f4ef] py-1.5 text-[14px] text-[#f7f4ef] placeholder:text-[#f7f4ef]/45 focus:outline-none tracking-[-0.02em]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 text-[13px] tracking-[-0.02em]">
                <span className="opacity-65 mr-1 uppercase text-[12px]">Язык:</span>
                {[
                  { key: 'all', label: 'Все' },
                  { key: 'RU', label: 'RU' },
                  { key: 'EN', label: 'EN' }
                ].map((l) => {
                  const active = archiveLangFilter === l.key;
                  return (
                    <button
                      key={l.key}
                      onClick={() => setArchiveLangFilter(l.key)}
                      className={`px-3 py-1 border border-[#f7f4ef] cursor-pointer vdl-invert-hover ${
                        active ? 'bg-[#f7f4ef] text-[#1e1e1e] font-medium' : 'bg-transparent text-[#f7f4ef]'
                      }`}
                    >
                      {l.label}
                    </button>
                  );
                })}

                {hasActiveArchiveFilters && (
                  <button
                    onClick={resetArchiveFilters}
                    className="ml-2 px-3 py-1 border border-[#f7f4ef]/60 text-[#f7f4ef] cursor-pointer vdl-invert-hover"
                  >
                    Сбросить фильтры
                  </button>
                )}
              </div>
            </div>
          </section>

          <section className="pt-8 grid grid-cols-1 lg:grid-cols-4 gap-[28px] items-start">
            <aside className="lg:col-span-1 space-y-8">
              <div>
                <div className="text-[13px] uppercase tracking-[-0.02em] mb-2.5 opacity-75">
                  Направления
                </div>
                <div className="border-t border-[#f7f4ef]">
                  <button
                    onClick={() => setArchiveDirectionFilter(0)}
                    className={`w-full py-2 px-2 border-b border-[#f7f4ef] flex items-center justify-between text-left text-[13px] tracking-[-0.02em] cursor-pointer vdl-invert-hover ${
                      archiveDirectionFilter === 0 ? 'bg-[#f7f4ef] text-[#1e1e1e] font-medium' : 'text-[#f7f4ef]'
                    }`}
                  >
                    <span>Все направления</span>
                    <span className="tabular-nums opacity-80">{archiveCounts.dirCounts[0]}</span>
                  </button>

                  {MODULES.map((m) => {
                    const active = archiveDirectionFilter === m.id;
                    return (
                      <button
                        key={m.id}
                        onClick={() => setArchiveDirectionFilter(m.id)}
                        className={`w-full py-2 px-2 border-b border-[#f7f4ef] flex items-center justify-between text-left text-[13px] tracking-[-0.02em] cursor-pointer vdl-invert-hover ${
                          active ? 'bg-[#f7f4ef] text-[#1e1e1e] font-medium' : 'text-[#f7f4ef]'
                        }`}
                      >
                        <span className="truncate pr-2">
                          <span className="tabular-nums mr-2 opacity-75">{m.code}</span>
                          {m.shortName}
                        </span>
                        <span className="tabular-nums opacity-80 shrink-0">
                          {archiveCounts.dirCounts[m.id] || 0}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-[13px] uppercase tracking-[-0.02em] mb-2.5 opacity-75">
                  Темы
                </div>
                <div className="border-t border-[#f7f4ef]">
                  {ARCHIVE_TOPICS.map((topic) => {
                    const active = archiveTopicFilter === topic.id;
                    const count = archiveCounts.topicCounts[topic.id] || 0;
                    return (
                      <button
                        key={topic.id}
                        onClick={() => setArchiveTopicFilter(topic.id)}
                        className={`w-full py-2 px-2 border-b border-[#f7f4ef] flex items-center justify-between text-left text-[13px] tracking-[-0.02em] cursor-pointer vdl-invert-hover ${
                          active ? 'bg-[#f7f4ef] text-[#1e1e1e] font-medium' : 'text-[#f7f4ef]'
                        }`}
                      >
                        <span className="truncate pr-2">{topic.label}</span>
                        <span className="tabular-nums opacity-80 shrink-0">{count}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </aside>

            <div className="lg:col-span-3">
              {filteredArchiveResources.length === 0 ? (
                <div className="border-t border-b border-[#f7f4ef] py-12 text-[16px] tracking-[-0.02em] opacity-75 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <span>По выбранным фильтрам ресурсов не найдено.</span>
                  <button
                    onClick={resetArchiveFilters}
                    className="px-4 py-2 border border-[#f7f4ef] text-[13px] cursor-pointer vdl-invert-hover self-start"
                  >
                    Показать все ресурсы
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-x-[28px] gap-y-[44px]">
                  {filteredArchiveResources.map((res) => {
                    const mod = MODULES.find(m => m.id === (archiveDirectionFilter || res.primaryModuleId));
                    const topicObj = ARCHIVE_TOPICS.find(t => t.id === (archiveTopicFilter === 'all' ? res.topicId : archiveTopicFilter));
                    const domain = res.url.replace(/^https?:\/\//, '').split('/')[0];

                    return (
                      <article
                        key={res.code}
                        className="group flex flex-col justify-between bg-[#1e1e1e]"
                      >
                        <div>
                          <div className="border-t border-[#f7f4ef] pt-2.5 pb-2 flex flex-wrap items-center justify-between gap-2 text-[12px] tracking-[-0.02em] opacity-80">
                            <div className="flex items-center gap-2.5">
                              <span className="font-medium tabular-nums text-[#f7f4ef]">{res.code}</span>
                              <span>-</span>
                              <span>{mod ? `${mod.code} ${mod.shortName}` : ''}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span>[{res.lang}]</span>

                            </div>
                          </div>

                          <h2 className="pb-3.5 text-[22px] sm:text-[25px] font-medium leading-[1.12] tracking-[-0.03em] text-[#f7f4ef]">
                            {res.title}
                          </h2>

                          <div className="border-t border-[#f7f4ef]/45 py-2 flex flex-wrap gap-1 items-center justify-between text-[12px] tracking-[-0.02em] opacity-75">
                            <span>{topicObj?.label}</span>
                            <span className="tabular-nums">{domain}</span>
                          </div>

                          <div className="mt-2">
                            <ResourceIllustration type={res.illustration} code={res.code} />
                          </div>

                          <p className="mt-4 text-[14.5px] leading-[1.45] tracking-[-0.02em] text-[#f7f4ef]/85">
                            {res.description}
                          </p>
                        </div>

                        <div className="mt-5">
                          <div className="flex flex-wrap items-center gap-1.5 pb-3">
                            <span className="text-[11px] uppercase tracking-[-0.02em] opacity-60 mr-1">
                              Недели:
                            </span>
                            {res.weeks.map((w) => (
                              <button
                                key={w.id}
                                onClick={() => {
                                  openWeek(w.id);
                                }}
                                title={w.title}
                                className="px-2 py-0.5 border border-[#f7f4ef]/55 text-[12px] tracking-[-0.02em] cursor-pointer vdl-invert-hover"
                              >
                                Нед. {String(w.id).padStart(2, '0')}
                              </button>
                            ))}
                          </div>

                          <a
                            href={res.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full py-2.5 px-3 border-t border-b border-[#f7f4ef] flex items-center justify-between text-[14px] font-medium tracking-[-0.02em] vdl-invert-hover"
                          >
                            <span>Открыть источник ({domain})</span>
                            <span className="text-[18px] leading-none">↗</span>
                          </a>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        </main>
      )}

      {/* ====================================================================
          ФУТЕР (SMALL PRINT FOOTER - 4 КОЛОНКИ)
      ==================================================================== */}
      <footer
        className="w-full px-[3.2vw] pt-10 pb-8 border-t text-[13px] font-medium leading-[1.35] tracking-[-0.02em]"
        style={{
          borderColor: isDarkPage ? '#f7f4ef' : '#120902',
          color: isDarkPage ? '#f7f4ef' : '#1e1e1e'
        }}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-[22px]">
          <div>
            <div>VDL / APPSEC TRACKER</div>
            <div className="font-normal opacity-75">
              Junior AppSec · основной курс и факультатив по ИИ
            </div>
          </div>

          <div>
            <div>ОСНОВНОЙ КУРС</div>
            <div className="font-normal opacity-75 tabular-nums">
              {stats.doneTasks}/{stats.totalTasks} задач - {stats.doneHours}/{stats.totalHours} ч ({stats.overallPercent}%)
            </div>
          </div>

          <div className="flex flex-col items-start gap-1">
            <button
              onClick={() => {
                setImportStatus('');
                setIsBackupModalOpen(true);
              }}
              className="underline underline-offset-4 cursor-pointer hover:opacity-70"
            >
              Облачная синхронизация (GitHub Gist)
            </button>
            <button
              onClick={handleExportJson}
              className="underline underline-offset-4 cursor-pointer hover:opacity-70"
            >
              Экспорт прогресса (JSON)
            </button>
          </div>

          <div className="flex flex-col items-start lg:items-end justify-between gap-1">
            <button
              onClick={() => setIsResetModalOpen(true)}
              className="underline underline-offset-4 cursor-pointer hover:opacity-70"
            >
              Сбросить весь прогресс
            </button>
            <div className="font-normal opacity-60">
              {isCloudConnected
                ? `GitHub Gist - ${syncConfig.gistId.slice(0, 8)}...`
                : 'Локальное хранение - localStorage'}
            </div>
          </div>
        </div>
      </footer>

      {/* ====================================================================
          ПОЛНОЭКРАННЫЙ ОВЕРЛЕЙ ИНДЕКСА (CONTENTS INDEX PANEL #1e1e1e)
      ==================================================================== */}
      {isIndexOpen && (
        <div className="fixed inset-0 z-50 bg-[#1e1e1e] text-[#f7f4ef] overflow-y-auto px-[3.2vw] pb-16">
          <div className="pt-5 pb-4 flex items-center justify-between">
            <span className="text-[18px] sm:text-[20px] font-medium tracking-[-0.02em]">
              VDL / APPSEC
            </span>
            <button
              onClick={() => setIsIndexOpen(false)}
              className="text-[15px] font-medium tracking-[-0.02em] border border-[#f7f4ef] px-3 py-1 cursor-pointer vdl-invert-hover"
            >
              Закрыть [ESC]
            </button>
          </div>

          <div className="pt-6 pb-5 border-b border-[#f7f4ef] grid grid-cols-2 lg:grid-cols-4 gap-[22px]">
            {['Курс', 'Junior', 'AppSec', '/ 01–05'].map((word) => (
              <div
                key={word}
                className="font-medium text-[#f7f4ef] leading-[0.85] tracking-[-0.05em]"
                style={{ fontSize: 'clamp(2rem, 4.2vw, 4.4rem)' }}
              >
                {word}
              </div>
            ))}
          </div>

          <div className="mt-6 bg-[#f7f4ef] text-[#1e1e1e] px-3 py-2 flex items-center justify-between text-[15px] sm:text-[18px] font-bold tracking-[-0.02em]">
            <span>Содержание · 28 недель</span>
            <span className="tabular-nums">{stats.fullPercent}%</span>
          </div>

          <div className="mt-2">
            {ROADMAP_WEEKS.map((week) => {
              const mod = MODULES.find((m) => m.id === week.moduleId);
              const ws = stats.weekStats[week.id];
              return (
                <button
                  key={week.id}
                  onClick={() => {
                    openWeek(week.id);
                  }}
                  className="w-full py-2.5 px-2 border-b border-[#f7f4ef]/60 grid grid-cols-1 sm:grid-cols-4 gap-2 items-baseline text-left text-[16px] sm:text-[18px] font-normal tracking-[-0.02em] cursor-pointer vdl-invert-hover"
                >
                  <span className="text-[13px] sm:text-[15px] opacity-75">
                    {mod?.code} {mod?.shortName}
                  </span>
                  <span className="sm:col-span-2">
                    Неделя {week.id} - {week.title}
                  </span>
                  <span className="flex items-center justify-between sm:justify-end gap-4 tabular-nums text-[14px] sm:text-[16px]">
                    <span className="opacity-75">{ws.percent}%</span>
                    <span className="font-medium">{week.code}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ====================================================================
          ПЛОСКАЯ МОДАЛКА СИНХРОНИЗАЦИИ (GITHUB GIST) И БЭКАПА (JSON)
      ==================================================================== */}
      {isBackupModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#1e1e1e]/80 flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-[580px] bg-[#f7f4ef] text-[#120902] border border-[#120902] my-8">
            <div className="bg-[#120902] text-[#f7f4ef] px-4 py-3 flex items-center justify-between">
              <span className="text-[16px] font-bold tracking-[-0.02em] uppercase">
                Синхронизация и резервная копия
              </span>
              <button
                onClick={() => setIsBackupModalOpen(false)}
                className="text-[13px] cursor-pointer underline underline-offset-4"
              >
                Закрыть
              </button>
            </div>

            <div className="p-5 space-y-6 text-[14px] tracking-[-0.02em]">
              {/* БЛОК 01: GITHUB GIST SYNC */}
              <div className="space-y-3.5">
                <div className="flex items-center justify-between border-b border-[#120902] pb-2">
                  <span className="font-bold uppercase text-[13px]">
                    01. Облачная синхронизация (GitHub Gist)
                  </span>
                  <span className="text-[12px] uppercase opacity-75">
                    {isCloudConnected
                      ? syncState === 'syncing'
                        ? 'Синхронизация...'
                        : syncState === 'error'
                        ? 'Ошибка'
                        : 'Подключено'
                      : 'Отключено'}
                  </span>
                </div>

                <p className="leading-[1.4] opacity-85">
                  Прогресс и заметки отправляются в GitHub Gist. Секретный Gist виден каждому, у кого есть ссылка. Не добавляй личные данные и секреты. Токен сохраняется в localStorage этого браузера. На общем устройстве используй локальный экспорт JSON.
                </p>

                <div className="space-y-3">
                  <div>
                    <label className="block text-[12px] uppercase opacity-70 mb-1">
                      GitHub Personal Access Token (Classic - только галочка gist)
                    </label>
                    <input
                      type="password"
                      value={tokenInput}
                      onChange={(e) => setTokenInput(e.target.value)}
                      placeholder="ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                      className="w-full bg-transparent border border-[#120902] px-3 py-2 text-[14px] text-[#120902] placeholder:text-[#120902]/40 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[12px] uppercase opacity-70 mb-1">
                      Gist ID (необязательно - найдется или создастся сам)
                    </label>
                    <input
                      type="text"
                      value={gistIdInput}
                      onChange={(e) => setGistIdInput(e.target.value)}
                      placeholder="Оставьте пустым для автопоиска или создания"
                      className="w-full bg-transparent border border-[#120902] px-3 py-2 text-[14px] text-[#120902] placeholder:text-[#120902]/40 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    onClick={handleConnectGist}
                    disabled={syncState === 'syncing'}
                    className="py-2 px-4 bg-[#120902] text-[#f7f4ef] font-medium cursor-pointer border border-[#120902] disabled:opacity-50"
                  >
                    {isCloudConnected ? 'Обновить подключение' : 'Подключить / Создать Gist'}
                  </button>

                  {isCloudConnected && (
                    <>
                      <button
                        onClick={handleForcePush}
                        disabled={syncState === 'syncing'}
                        className="py-2 px-3 bg-transparent text-[#120902] font-medium cursor-pointer border border-[#120902] vdl-invert-hover-light disabled:opacity-50"
                      >
                        Отправить ↑
                      </button>
                      <button
                        onClick={handleForcePull}
                        disabled={syncState === 'syncing'}
                        className="py-2 px-3 bg-transparent text-[#120902] font-medium cursor-pointer border border-[#120902] vdl-invert-hover-light disabled:opacity-50"
                      >
                        Загрузить ↓
                      </button>
                      <button
                        onClick={handleDisconnectGist}
                        className="py-2 px-3 bg-transparent text-[#120902] cursor-pointer border border-[#120902]/50 vdl-invert-hover-light"
                      >
                        Отключить
                      </button>
                    </>
                  )}
                </div>

                {syncMessage && (
                  <div className="p-3 border border-[#120902] bg-[#e3ddd5]/55 text-[13px] leading-[1.35]">
                    {syncMessage}
                  </div>
                )}
              </div>

              {/* БЛОК 02: ЛОКАЛЬНЫЙ JSON БЭКАП */}
              <div className="space-y-3.5 pt-2">
                <div className="border-b border-[#120902] pb-2 font-bold uppercase text-[13px]">
                  02. Локальная резервная копия (JSON)
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    onClick={handleExportJson}
                    className="py-2 px-4 bg-transparent text-[#120902] font-medium cursor-pointer border border-[#120902] vdl-invert-hover-light"
                  >
                    Скачать JSON
                  </button>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="py-2 px-4 bg-transparent text-[#120902] font-medium cursor-pointer border border-[#120902] vdl-invert-hover-light"
                  >
                    Загрузить JSON
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json"
                    onChange={handleImportJson}
                    className="hidden"
                  />
                </div>

                {importStatus && (
                  <div className="p-3 border border-[#120902] bg-[#e3ddd5]/50 text-[13px]">
                    {importStatus}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          ПЛОСКАЯ МОДАЛКА ПОДТВЕРЖДЕНИЯ СБРОСА
      ==================================================================== */}
      {isResetModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#1e1e1e]/80 flex items-center justify-center p-4">
          <div className="w-full max-w-[440px] bg-[#f7f4ef] text-[#120902] border border-[#120902]">
            <div className="bg-[#120902] text-[#f7f4ef] px-4 py-3 text-[16px] font-bold tracking-[-0.02em] uppercase">
              Подтверждение сброса
            </div>
            <div className="p-5 space-y-5 text-[15px] tracking-[-0.02em]">
              <p className="leading-[1.4]">
                Вы уверены, что хотите сбросить все выполненные задачи и заметки по всем 28 неделям? Это действие нельзя отменить без резервной копии JSON.
              </p>
              <div className="flex items-center justify-end gap-3">
                <button
                  onClick={() => setIsResetModalOpen(false)}
                  className="py-2 px-4 border border-[#120902] cursor-pointer vdl-invert-hover-light"
                >
                  Отмена
                </button>
                <button
                  onClick={handleConfirmReset}
                  className="py-2 px-4 bg-[#120902] text-[#f7f4ef] font-medium cursor-pointer border border-[#120902]"
                >
                  Сбросить все
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
