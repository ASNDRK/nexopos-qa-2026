// tests/k6/performance_test.js
// Prueba de rendimiento con k6 para NexoPos
// Ejecutar con: k6 run tests/k6/performance_test.js

import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Counter, Rate, Trend } from 'k6/metrics';

// ─── Métricas personalizadas ────────────────────────────────────────────────
const loginExitosos   = new Counter('login_exitosos');
const loginFallidos   = new Counter('login_fallidos');
const tasaErrores     = new Rate('tasa_errores');
const tiempoLogin     = new Trend('tiempo_login_ms');
const tiempoDashboard = new Trend('tiempo_dashboard_ms');

// ─── Configuración de carga ─────────────────────────────────────────────────
export const options = {
  stages: [
    { duration: '15s', target: 10 },  // Rampa: 0 → 10 usuarios en 15 seg
    { duration: '30s', target: 50 },  // Carga: sostener 50 usuarios por 30 seg
    { duration: '15s', target: 0  },  // Bajada: 50 → 0 usuarios
  ],
  thresholds: {
    // RNF01: El sistema deberá responder en menos de 3 segundos
    http_req_duration: ['p(95)<3000', 'p(99)<5000'],
    // Tasa de errores debe ser menor al 1%
    tasa_errores: ['rate<0.01'],
  },
};

const BASE_URL = 'http://localhost:8000';

// ─── Escenario principal ─────────────────────────────────────────────────────
export default function () {

  group('1. Autenticación', () => {
    const payload = JSON.stringify({
      username: 'admin@nexopos.com',
      password: 'Admin123!',
    });

    const params = {
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
    };

    const inicio = Date.now();
    const res = http.post(`${BASE_URL}/api/sign-in`, payload, params);
    const duracion = Date.now() - inicio;

    tiempoLogin.add(duracion);
    tasaErrores.add(res.status !== 200);

    const loginOk = check(res, {
      'Login: status 200': (r) => r.status === 200,
      'Login: tiempo < 3000ms': (r) => r.timings.duration < 3000,
      'Login: contiene token': (r) => {
        try {
          return JSON.parse(r.body).token !== undefined;
        } catch { return false; }
      },
    });

    if (loginOk) {
      loginExitosos.add(1);
    } else {
      loginFallidos.add(1);
      console.log(`❌ Login falló. Status: ${res.status} | Body: ${res.body.substring(0, 200)}`);
    }

    sleep(1);
  });

  group('2. Página de login (GET)', () => {
    const inicio = Date.now();
    const res = http.get(`${BASE_URL}/sign-in`);
    tiempoDashboard.add(Date.now() - inicio);

    check(res, {
      'GET /sign-in: status 200': (r) => r.status === 200,
      'GET /sign-in: tiempo < 3000ms': (r) => r.timings.duration < 3000,
    });

    sleep(0.5);
  });

  group('3. API productos (GET público)', () => {
    const res = http.get(`${BASE_URL}/api/products`, {
      headers: { 'Accept': 'application/json' },
    });

    check(res, {
      'GET /api/products: status OK': (r) => r.status === 200 || r.status === 401,
      'GET /api/products: tiempo < 3000ms': (r) => r.timings.duration < 3000,
    });

    sleep(0.5);
  });
}

// ─── Resumen al terminar ─────────────────────────────────────────────────────
export function handleSummary(data) {
  const summary = {
    timestamp: new Date().toISOString(),
    metricas: {
      tiempo_promedio_ms: Math.round(data.metrics.http_req_duration?.values?.avg || 0),
      p95_ms: Math.round(data.metrics.http_req_duration?.values?.['p(95)'] || 0),
      p99_ms: Math.round(data.metrics.http_req_duration?.values?.['p(99)'] || 0),
      tasa_error_pct: ((data.metrics.tasa_errores?.values?.rate || 0) * 100).toFixed(2) + '%',
      solicitudes_total: data.metrics.http_reqs?.values?.count || 0,
      solicitudes_por_seg: (data.metrics.http_reqs?.values?.rate || 0).toFixed(2),
    },
    thresholds_ok: Object.entries(data.metrics).every(([, v]) => !v.thresholds || Object.values(v.thresholds).every(t => t.ok)),
  };

  // Guardar JSON con resultados
  require('fs').writeFileSync('evidencias/k6-resultados.json', JSON.stringify(summary, null, 2));

  console.log('\n📊 RESUMEN DE RENDIMIENTO:');
  console.log(JSON.stringify(summary.metricas, null, 2));
  console.log(`\n✅ Thresholds cumplidos: ${summary.thresholds_ok ? 'SÍ' : 'NO'}`);

  return {
    stdout: JSON.stringify(summary, null, 2),
  };
}
