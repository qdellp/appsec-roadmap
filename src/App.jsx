import { prepFor } from './preparation.js'
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { MODULES, ROADMAP_WEEKS, OPTIONAL, calculateProgress, routeFor } from './course.js'
import { Icon, Modal, Outline, WeekList } from './Navigation.jsx'
import { Start, Classroom } from './Study.jsx'
import { readLearning, showSetup } from './learning.js'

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
    <div className="illustration">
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
  // The axis runs from the foundation at the bottom to the portfolio at the top.
  const labels = ['Фундамент', 'AppSec', 'DevSecOps', 'ИИ · по желанию', 'Портфолио']
  return <svg className="stack" viewBox="0 0 540 354" role="group" aria-label="Перейти к модулю">
    <defs>
      <linearGradient id="glass" x2="95%" y2="65%">
        <stop stopColor="#ffffff"/><stop offset="1" stopColor="#c2dbcd"/>
      </linearGradient>
      <linearGradient id="jade" x2="85%" y2="85%">
        <stop stopColor="#c2f7b0"/><stop offset="1" stopColor="#60cb94"/>
      </linearGradient>
      <pattern id="grid" width="36" height="12" patternUnits="userSpaceOnUse">
        <path d="M0 0 36 12M36 0 0 12" stroke="#356651" strokeWidth=".55" opacity=".32"/>
      </pattern>
    </defs>
    <path d="M54 50v240M198 2v344M342 50v240M30 50h330M30 290h330" stroke="#729383" strokeDasharray="2 5"/>
    {MODULES.slice().reverse().map(({id,code})=>{
      const current = selectedModuleId===id
      const activate = ()=>onSelectModule(id)
      return <g key={id} role="button" className="layer" tabIndex={0} transform={`translate(198 ${290-(id-1)*60})`}
        aria-label={labels[id-1]+', выполнено '+moduleStats[id].percent+'%'}
        onClick={activate} onKeyDown={e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();activate()}}}>
        <title>{labels[id-1]} · {moduleStats[id].percent}%</title>
        <g stroke={current?'#104830':'#466858'} strokeLinejoin="round">
          <path d="M-144 0v10L0 58V48Z" fill={current?'#186044':'#edf5ed'}/>
          <path d="M144 0v10L0 58V48Z" fill={current?'#103f32':'#96bbab'}/>
          <path d="M-144 0 0-48 144 0 0 48Z" fill={current?'url(#jade)':'url(#glass)'} fillOpacity=".87"/>
          <path d="M-144 0 0-48 144 0 0 48Z" fill="url(#grid)" stroke="none"/>
          <path d="M-72-24 72 24M72-24-72 24" opacity=".38" strokeDasharray="3 3"/>
          <path d="M144 0h38"/>
        </g>
        <circle cx="144" r="3" fill="#225c48"/>
        <text x="192" y="5" fontSize="12" fontFamily="monospace" fill="#567368">{code}</text>
        <text x="216" y="5" fontSize="14" fontWeight={current?650:450} fill="#203f34">{labels[id-1]}</text>
      </g>
    })}
  </svg>
}

function currentView() {
  const view = window.location.hash.slice(1)
  return ['study','archive'].includes(view) ? view : 'overview'
}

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
  const [learning, setLearning] = useState(() => readLearning(initialLocal.learning));
  const [storageWarning, setStorageWarning] = useState('');
  function patchLearning(patch) {
    setLearning(prev => ({...prev, ...patch}));
  }
  function changeWeek(id, patch) {
    setLearning(prev => ({...prev, [id]: {...prev[id], ...patch}}));
  }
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
  const skipNextAutoPushRef = useRef(false);
  const lastSavedPayload = useRef(null);

  // UI-состояния
  const [activeView, setActiveView] = useState(currentView)
  useEffect(() => {
    const navigate = () => {
      setActiveView(currentView())
      window.scrollTo(0,0)
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])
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
      version: 2,
      learning,
      updatedAt: timestamp || new Date().toISOString(),
      completedTasks,
      notes,
      selectedWeekId
    }),
    [completedTasks, notes, learning, selectedWeekId]
  );

  // Сохранение локального прогресса при изменении
  useEffect(() => {
    if (lastSavedPayload.current === buildPayload) return;
    const firstRender = !lastSavedPayload.current;
    lastSavedPayload.current = buildPayload;
    if (firstRender) return;
    if (skipNextAutoPushRef.current) return;
    const nowIso = new Date().toISOString();
    setLocalUpdatedAt(nowIso);
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          completedTasks,
          notes,
          learning,
          selectedWeekId,
          updatedAt: nowIso
        })
      );
      queueMicrotask(() => setStorageWarning(''));
    } catch (e) {
      queueMicrotask(() => setStorageWarning('Браузер не сохранил изменения. Выгрузи JSON через «Мои данные», прежде чем закрыть страницу.'));
      console.error('Ошибка сохранения в localStorage:', e);
    }
  }, [buildPayload, completedTasks, notes, learning, selectedWeekId]);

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
        const localHasAny = Object.keys(learning).length > 0 || Object.values(completedTasks).some(Boolean) || Object.values(notes).some((n) => n && n.trim());

        if (!localHasAny || remoteTime > localTime) {
          skipNextAutoPushRef.current = true;
          setCompletedTasks(data.completedTasks || {});
          setNotes(data.notes || {});
          setLearning(readLearning(data.learning));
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

  const lastSyncedPayload = useRef(buildPayload);

  // Автоматическая отправка в GitHub Gist с задержкой (debounce 1.2 сек)
  useEffect(() => {
    if (!syncConfig.token || !syncConfig.gistId) return;
    if (skipNextAutoPushRef.current || buildPayload === lastSyncedPayload.current) {
      lastSyncedPayload.current = buildPayload;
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
  }, [completedTasks, notes, learning, selectedWeekId, localUpdatedAt, syncConfig.token, syncConfig.gistId, buildPayload]);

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
        const localHasAny = Object.keys(learning).length > 0 || Object.values(completedTasks).some(Boolean) || Object.values(notes).some((n) => n && n.trim());
        const remoteHasAny = Object.keys(data.learning || {}).length > 0 ||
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
          setLearning(readLearning(data.learning));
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
      setLearning(readLearning(data.learning));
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
        const inGoal = [week.goal, week.lesson, week.result, week.question, week.answer, week.lead, week.reading, ...week.parts.flatMap((p,i) => [p.label, p.brief, p.body, p.worked, prepFor(week,i)?.[0] || "", prepFor(week,i)?.[2] || ""]), String(week.id)]
          .some(field => field.toLowerCase().includes(q));
        const inCode = week.code.toLowerCase().includes(q);
        const inTags = week.tags.some((t) => t.toLowerCase().includes(q));
        const inTasks = week.tasks.some((t) => t.text.toLowerCase().includes(q));
        const inResources = week.resources.some((r) => [r.title, ...Object.values(r.focus || {})].some(text=>text.toLowerCase().includes(q)));
        if (!inTitle && !inGoal && !inCode && !inTags && !inTasks && !inResources) {
          return false;
        }
      }
      return true;
    });
  }, [selectedModuleId, statusFilter, searchQuery, stats.weekStats]);

  const activeWeek = ROADMAP_WEEKS.find((w) => w.id === selectedWeekId) || ROADMAP_WEEKS[0];
  const activeModule = MODULES.find((m) => m.id === activeWeek.moduleId) || MODULES[0];

  // Keep a single entry per URL with all its week associations.
  const uniqueResources = useMemo(() => {
    const byUrl = new Map()
    for (const week of ROADMAP_WEEKS) {
      for (const res of week.resources) {
        if (!byUrl.has(res.url)) byUrl.set(res.url, {...res, weeks:[]})
        byUrl.get(res.url).weeks.push(week)
      }
    }
    return [...byUrl.values()]
  }, [])

  const archiveCounts = useMemo(() => {
    const dirCounts = { 0: uniqueResources.length };
    MODULES.forEach((m) => {
      dirCounts[m.id] = uniqueResources.filter((r) => r.weeks.some(w=>w.moduleId===m.id)).length;
    });

    const topicCounts = { all: uniqueResources.length };
    ARCHIVE_TOPICS.forEach((t) => {
      if (t.id !== 'all') {
        topicCounts[t.id] = uniqueResources.filter((r) => r.weeks.some(w=>w.topicId===t.id)).length;
      }
    });

    return { dirCounts, topicCounts };
  }, [uniqueResources]);

  const archiveGroups = useMemo(() => {
    const q = archiveSearch.trim().toLowerCase()
    const groups = new Map()
    for (const res of uniqueResources) {
      if (archiveLangFilter !== 'all' && res.lang !== archiveLangFilter) continue
      const week = res.weeks.find(w => {
        if (archiveDirectionFilter && w.moduleId !== archiveDirectionFilter) return false
        if (archiveTopicFilter !== 'all' && w.topicId !== archiveTopicFilter) return false
        if (!q) return true
        const topic = ARCHIVE_TOPICS.find(t=>t.id===w.topicId)
        return [res.title,res.url,topic?.label].some(v=>v?.toLowerCase().includes(q))
      })
      if (!week) continue
      if (!groups.has(week)) groups.set(week,[])
      groups.get(week).push(res)
    }
    return [...groups].sort(([a],[b])=>a.id-b.id)
  }, [uniqueResources, archiveDirectionFilter, archiveTopicFilter, archiveLangFilter, archiveSearch])
  const sourceCount = archiveGroups.reduce((count, [,items])=>count+items.length,0)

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
    const first = ROADMAP_WEEKS.find(w=>w.moduleId === modId)
    if (first) openWeek(first.id)
  }

  const lessonRef = useRef(null);
  const route = routeFor(activeWeek);
  const position = route.indexOf(activeWeek);
  const previous = route[position - 1];
  const next = route[position + 1];

  function openWeek(id, keepFilters = false, section, part) {
    const target = ROADMAP_WEEKS.find(week => week.id === id);
    if (!target) return;
    if (section !== undefined) changeWeek(id, {section, ...(part != null ? {part} : {})});
    if (!keepFilters) {
      if (target.moduleId !== selectedModuleId) setSelectedModuleId(0);
      setSearchQuery('');
      setStatusFilter('all');
    }
    setSelectedWeekId(id);
    if (window.location.hash !== '#study') window.location.hash = 'study';
    setIsIndexOpen(false);
    requestAnimationFrame(() => {
      lessonRef.current?.focus({ preventScroll: true });
      window.scrollTo(0,0);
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
        setLearning(readLearning(parsed.learning));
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
    setLearning({});
    setSelectedWeekId(1);
    setSelectedModuleId(0);
    setIsResetModalOpen(false);
    setImportStatus('Весь прогресс сброшен.');
  };


  const activeWeekStats = stats.weekStats[activeWeek.id];
  const currentRecord = learning[activeWeek.id] || {};
  const preparing = !currentRecord.section && showSetup(activeWeek,currentRecord,completedTasks)
  const isCloudConnected = Boolean(syncConfig.token && syncConfig.gistId);

  const syncLabel =
    syncState === 'syncing'
      ? 'Синхр...'
      : syncState === 'synced'
      ? `Облако${lastSyncedAt ? ` (${lastSyncedAt})` : ''}`
      : syncState === 'error'
      ? 'Ошибка синхр.'
      : 'Синхронизация';

  const outline = <Outline weeks={filteredWeeks} stats={stats} active={activeWeek} onOpen={openWeek}
    search={searchQuery} setSearch={setSearchQuery} status={statusFilter} setStatus={setStatusFilter}
    mod={selectedModuleId} setMod={setSelectedModuleId}/>
  const showData = () => { setImportStatus(''); setIsBackupModalOpen(true) }

  return (
    <div className="portal">
      <header>
        <div className="wrap bar">
          <a className="logo" href="#overview"><Icon name="layers" size={29}/>VDL <span>/</span> AppSec</a>
          <nav aria-label="Основное меню">
            {[['overview','Обзор'],['study','Обучение'],['archive','Библиотека']].map(([view,label])=>
              <a href={'#'+view} key={view} aria-current={activeView===view?'page':undefined}>{label}</a>
            )}
          </nav>
          <div className="utilities">
            <button onClick={showData} title={syncLabel} className={'data '+syncState}>
              <Icon name="data"/>Мои данные
              {isCloudConnected && <span className="syncDot" aria-label={syncLabel} role="img"/>}
            </button>
            <button className="toc" aria-label="Оглавление" title="Оглавление" onClick={()=>setIsIndexOpen(true)}><Icon name="list" size={21}/></button>
          </div>
        </div>
      </header>
      {activeView==='overview' && <main className="wrap">
        <Start week={activeWeek} stats={stats} completed={completedTasks} onOpen={openWeek} learning={learning}
          patch={patchLearning} outline={outline}
          onSetup={()=>{changeWeek(1,{section:0,setup:true}); openWeek(1)}}
          graphic={<AxonometricStack selectedModuleId={activeWeek.moduleId} onSelectModule={handleSelectModule} moduleStats={stats.moduleStats}/>}/>
      </main>}

      {activeView==='study' && <main className="wrap reader">
        <aside>
          <button className="whole" onClick={()=>setIsIndexOpen(true)}><Icon name="list"/>Вся программа <span>↗</span></button>
          <div className="moduleTitle">
            <div className="eyebrow">Модуль {activeModule.code}</div>
            <h2>{activeModule.name}</h2>
          </div>
          <WeekList weeks={ROADMAP_WEEKS.filter(w=>w.moduleId===activeModule.id)}
            active={activeWeek} stats={stats} onOpen={openWeek}/>
        </aside>
        <article ref={lessonRef} tabIndex={-1} className="weekPage">
          <div className="weekHead">
            <button className="eyebrow" onClick={()=>setIsIndexOpen(true)}><Icon name="book"/> {activeModule.shortName} &nbsp; / &nbsp; Неделя {activeWeek.id}</button>
            <div className="pager">
              <button onClick={()=>openWeek(previous.id)} disabled={!previous} aria-label="Предыдущая неделя" title={previous?.title}>←</button>
              <button onClick={()=>openWeek(next.id)} disabled={!next} aria-label="Следующая неделя" title={next?.title}>→</button>
            </div>
          </div>
          {preparing ? <h1>Установка и настройка Linux</h1> : <>
          <h1>{activeWeek.title.replace(' • ', ' · ')}</h1>
          <p className="goal">{activeWeek.goal}</p>
          <div className="meta">
            <span><Icon name="clock" size={17}/>{activeWeek.hoursTotal} ч</span>
            <span>Теория {activeWeek.hoursTheory} ч · Практика {activeWeek.hoursPractice} ч</span>
            <span><Icon name="check" size={17}/>{activeWeekStats.done} из {activeWeekStats.total} заданий</span>
          </div></>}
          <Classroom key={activeWeek.id} week={activeWeek} completed={completedTasks}
            record={currentRecord} update={patch => changeWeek(activeWeek.id, patch)}
            toggle={toggleTask} toggleAll={toggleAllTasksInWeek} onOpen={openWeek}
            notes={notes[activeWeek.id] || ''} onNote={handleNoteChange}
            saved={noteSavedBadge} connected={isCloudConnected} warning={storageWarning} />
          {!preparing && <nav className="endWeek" aria-label="Переход между неделями">
            <button onClick={()=>setIsIndexOpen(true)}>К оглавлению</button>
            {activeWeek.id===22 && <button onClick={()=>openWeek(OPTIONAL[0].id)}>Факультатив · ИИ</button>}
            {activeWeek.optional && <button onClick={()=>openWeek(27)}>К портфолио →</button>}
            {next && <button onClick={()=>openWeek(next.id)}>Далее · Неделя {next.id} →</button>}
          </nav>}
        </article>
      </main>}

      {activeView==='archive' && <main className="wrap archive">
        <div className="eyebrow">Источники по всем модулям</div>
        <div className="sectionTitle">
          <h1>Библиотека</h1>
          <span aria-live="polite">{sourceCount} из {uniqueResources.length} материалов</span>
        </div>
        <p className="auditDate">Материалы обновлены 15 декабря 2026 года. В каждом уроке есть основной материал и подсказка, какой раздел изучить.</p>
        <div className="tools">
          <label className="search"><Icon name="search"/><input aria-label="Искать материалы" type="search" value={archiveSearch}
            onChange={e=>setArchiveSearch(e.target.value)} placeholder="Название, домен или тема"/></label>
          <select aria-label="Направление" value={archiveDirectionFilter} onChange={e=>setArchiveDirectionFilter(Number(e.target.value))}>
            <option value="0">Все направления</option>
            {MODULES.map(m=><option key={m.id} value={m.id}>{m.shortName} ({archiveCounts.dirCounts[m.id]})</option>)}
          </select>
          <select aria-label="Тема" value={archiveTopicFilter} onChange={e=>setArchiveTopicFilter(e.target.value)}>
            {ARCHIVE_TOPICS.map(t=><option value={t.id} key={t.id}>{t.label} ({archiveCounts.topicCounts[t.id]})</option>)}
          </select>
          <select aria-label="Язык" value={archiveLangFilter} onChange={e=>setArchiveLangFilter(e.target.value)}>
            <option value="all">Все языки</option><option value="RU">Русский</option><option value="EN">Английский</option>
          </select>
        </div>
        {hasActiveArchiveFilters && <div className="matches">
          {sourceCount===0 && 'Материалов по этим условиям нет.'}
          <button onClick={resetArchiveFilters}>Сбросить фильтры</button>
        </div>}
        <div className="shelf">
          {archiveGroups.map(([week, sources])=><section className="collection" key={week.id}>
            <div className="subject">
              <ResourceIllustration type={week.illustration} code={week.code}/>
              <div className="eyebrow">{MODULES.find(m=>m.id===week.moduleId).shortName} · Неделя {week.id}</div>
              <h2>{week.title.replace(' • ', ' · ')}</h2>
              <p>{week.goal}</p>
              <button onClick={()=>openWeek(week.id)}>К занятиям <Icon name="arrow"/></button>
            </div>
            <div className="resources">
              {sources.map(res=><article key={res.url}>
                <a href={res.url} target="_blank" rel="noopener noreferrer">
                  <div className="resourceMeta">{res.url.split('/')[2]} &nbsp;·&nbsp; {res.lang}</div>
                  <h3>{res.title.replace(' • ', ' · ')} <span>↗</span></h3>
                </a>
                <div className="related">
                  {res.weeks.map(w=><button key={w.id} title={w.title} onClick={()=>openWeek(w.id)}>Нед. {String(w.id).padStart(2,'0')}</button>)}
                </div>
              </article>)}
            </div>
          </section>)}
        </div>
      </main>}

      <footer className="wrap">
        <span>VDL / AppSec &nbsp; · &nbsp; {isCloudConnected ? 'GitHub Gist' : 'Данные в браузере'}</span>
        <button onClick={showData}>Облачная синхронизация (GitHub Gist)</button>
        <button onClick={handleExportJson}>Экспорт прогресса (JSON)</button>
        <button onClick={()=>setIsResetModalOpen(true)}>Сбросить весь прогресс</button>
      </footer>

      {isIndexOpen && <Modal title="Программа курса" className="contents" onClose={()=>setIsIndexOpen(false)}>
        <div className="catalog">{outline}</div>
      </Modal>}
      {isBackupModalOpen && <Modal title="Синхронизация и резервная копия" onClose={()=>setIsBackupModalOpen(false)}>
            <div className="p-5 space-y-6 text-[14px] tracking-[-0.02em]">
              {/* БЛОК 01: GITHUB GIST SYNC */}
              <div className="space-y-3.5">
                <div className="flex flex-wrap gap-2 items-center justify-between border-b pb-2">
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

                <p className="opacity-85">
                  Прогресс, ответы на вопросы и заметки отправляются в GitHub Gist. Секретный Gist виден каждому, у кого есть ссылка. Не добавляй личные данные и секреты. Токен сохраняется в localStorage этого браузера. На общем устройстве используй локальный экспорт JSON.
                </p>

                <div className="space-y-3">
                  <div>
                    <label className="block text-[12px] uppercase opacity-70 mb-1">
                      GitHub Personal Access Token (Classic - только галочка gist)
                    </label>
                    <input
                      type="password"
                      aria-label="GitHub Personal Access Token"
                      value={tokenInput}
                      onChange={(e) => setTokenInput(e.target.value)}
                      placeholder="ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                      className="w-full bg-transparent border border-[#120902] px-3 py-2 text-[14px] text-[#120902] placeholder:text-[#120902]/40"
                    />
                  </div>

                  <div>
                    <label className="block text-[12px] uppercase opacity-70 mb-1">
                      Gist ID (необязательно - найдется или создастся сам)
                    </label>
                    <input
                      type="text"
                      aria-label="Gist ID"
                      value={gistIdInput}
                      onChange={(e) => setGistIdInput(e.target.value)}
                      placeholder="Оставьте пустым для автопоиска или создания"
                      className="w-full bg-transparent border border-[#120902] px-3 py-2 text-[14px] text-[#120902] placeholder:text-[#120902]/40"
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

                <p>При загрузке файла текущие заметки, ответы и отметки заменятся данными из него.</p>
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
      </Modal>}
      {isResetModalOpen && <Modal title="Подтверждение сброса" onClose={()=>setIsResetModalOpen(false)}>
            <div className="p-5 space-y-5 text-[15px] tracking-[-0.02em]">
              <p className="leading-[1.4]">
                Вы уверены, что хотите сбросить отметки, тесты, ответы и заметки за все 28 недель? Это действие нельзя отменить без резервной копии JSON.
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
      </Modal>}
    </div>
  )
}
