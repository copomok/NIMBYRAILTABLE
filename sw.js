const CACHE_NAME = 'nimbirail-2027010106';
const ACTIVE_INCIDENT_PLAN = '/NIMBYRAILTABLE/data/nimbi_active_incident_plan.js';
const ACTIVE_INCIDENT_EXPIRES = Date.parse('2026-12-07T04:00:00+09:00');
const ASSETS = [
  '/NIMBYRAILTABLE/js/shared/nimbi_rail_domain.js',
  '/NIMBYRAILTABLE/',
  '/NIMBYRAILTABLE/index.html',
  '/NIMBYRAILTABLE/assets/css/nimbi_rail.css',
  '/NIMBYRAILTABLE/assets/css/nimbi_redesign.css',
  '/NIMBYRAILTABLE/assets/css/nimbi_operations_hub.css',
  '/NIMBYRAILTABLE/assets/css/nimbi_incident.css',
  '/NIMBYRAILTABLE/js/nimbi_rail.js',
  '/NIMBYRAILTABLE/data/nimbi_rail_data.js',
  '/NIMBYRAILTABLE/data/nimbi_north_ingame_routes.js',
  '/NIMBYRAILTABLE/data/nimbi_north_rail_revision.js',
  '/NIMBYRAILTABLE/data/nimbi_global_schedule_revision.js',
  '/NIMBYRAILTABLE/data/nimbi_20261030_revision.js',
  '/NIMBYRAILTABLE/assets/notices/20261030-north-timetable-revision.svg',
  '/NIMBYRAILTABLE/assets/notices/20261029-overtake-audit.svg',
  '/NIMBYRAILTABLE/assets/notices/20261029-overtake-retimings-full.svg',
  '/NIMBYRAILTABLE/assets/notices/20261205-boeun-incident-adjustments.svg',
  '/NIMBYRAILTABLE/data/nimbi_gonam_itx_revision.js',
  '/NIMBYRAILTABLE/data/nimbi_pass_stations_revision.js',
  '/NIMBYRAILTABLE/data/nimbi_20261027_revision.js',
  '/NIMBYRAILTABLE/js/core/nimbi_rail_index.js',
  '/NIMBYRAILTABLE/data/nimbi_station_data.js',
  '/NIMBYRAILTABLE/data/nimbi_gyeongui_20261027_revision.js',
  '/NIMBYRAILTABLE/data/nimbi_north_station_revision.js',
  '/NIMBYRAILTABLE/data/nimbi_platform_db.js',
  '/NIMBYRAILTABLE/data/nimbi_realplat.js',
  '/NIMBYRAILTABLE/data/nimbi_homonyms.js',
  '/NIMBYRAILTABLE/data/nimbi_station_db_updates.js',
  '/NIMBYRAILTABLE/data/nimbi_metro_platform_directions.js',
  '/NIMBYRAILTABLE/data/nimbi_regional_platforms.js',
  '/NIMBYRAILTABLE/data/nimbi_station_history.js',
  '/NIMBYRAILTABLE/data/nimbi_rail_notices.js',
  '/NIMBYRAILTABLE/data/nimbi_incident_plan.js',
  '/NIMBYRAILTABLE/data/nimbi_active_incident_plan.js',
  '/NIMBYRAILTABLE/assets/notices/20261205-06-rain-shadow-audit.csv',
  '/NIMBYRAILTABLE/assets/notices/20261205-06-rain-adjustments.csv',
  '/NIMBYRAILTABLE/assets/notices/20261205-06-rain-adjustments-20261205-1.svg',
  '/NIMBYRAILTABLE/assets/notices/20261205-06-rain-adjustments-20261205-2.svg',
  '/NIMBYRAILTABLE/assets/notices/20261205-06-rain-adjustments-20261206-1.svg',
  '/NIMBYRAILTABLE/assets/notices/20261205-06-rain-adjustments-20261206-2.svg',
  '/NIMBYRAILTABLE/assets/notices/20261205-06-rain-adjustments-20261206-3.svg',
  '/NIMBYRAILTABLE/assets/notices/20261205-06-rain-adjustments-20261206-4.svg',
  '/NIMBYRAILTABLE/reports/2026-12-05-major-incident-shadow.md',
  '/NIMBYRAILTABLE/data/nimbi_pax.js',
  '/NIMBYRAILTABLE/data/nimbi_train_demand.js',
  '/NIMBYRAILTABLE/data/nimbi_demand_data.js',
  '/NIMBYRAILTABLE/js/features/nimbi_demand.js',
  '/NIMBYRAILTABLE/js/features/nimbi_booking_dynamics.js',
  '/NIMBYRAILTABLE/js/features/nimbi_inventory.js',
  '/NIMBYRAILTABLE/js/features/nimbi_delay.js',
  '/NIMBYRAILTABLE/pages/nimbi_delay_explanation.html',
  '/NIMBYRAILTABLE/data/nimbi_metro.js',
  '/NIMBYRAILTABLE/data/nimbi_metro_sched.js',
  '/NIMBYRAILTABLE/data/nimbi_metro_schedule_updates.js',
  '/NIMBYRAILTABLE/data/nimbi_metro_service_policy.js',
  '/NIMBYRAILTABLE/data/nimbi_metro_geo.js',
  '/NIMBYRAILTABLE/data/nimbi_metro_20260924_update.js',
  '/NIMBYRAILTABLE/data/nimbi_metro_station_renames.js',
  '/NIMBYRAILTABLE/data/nimbi_metro_20261023_update.js',
  '/NIMBYRAILTABLE/data/nimbi_current_geo_map.js',
  '/NIMBYRAILTABLE/data/nimbi_current_metro_geometry.js',
  '/NIMBYRAILTABLE/data/nimbi_metro_20270101_update.js',
  '/NIMBYRAILTABLE/data/nimbi_metro_20270101_followup.js',
  '/NIMBYRAILTABLE/data/nimbi_metro_draft_geometry.js',
  '/NIMBYRAILTABLE/data/nimbi_20261027_metro_routes.js',
  '/NIMBYRAILTABLE/js/features/nimbi_congestion.js',
  '/NIMBYRAILTABLE/js/features/nimbi_engagement.js',
  '/NIMBYRAILTABLE/js/features/nimbi_operations_hub.js',
  '/NIMBYRAILTABLE/js/features/nimbi_shell.js',
  '/NIMBYRAILTABLE/manifest.json',
  '/NIMBYRAILTABLE/assets/icons/icon-192.png',
  '/NIMBYRAILTABLE/assets/icons/icon-512.png',
  '/NIMBYRAILTABLE/assets/notices/20260620-ktx-adjustments.svg',
  '/NIMBYRAILTABLE/assets/notices/20260627-regional-changes.svg',
  '/NIMBYRAILTABLE/assets/notices/20260627-regional-changes-full.svg',
  '/NIMBYRAILTABLE/assets/notices/20260627-chungju-itx.svg',
  '/NIMBYRAILTABLE/assets/notices/20260627-chungju-itx-full.svg',
  '/NIMBYRAILTABLE/assets/notices/20260703-overtake-corrections.svg',
  '/NIMBYRAILTABLE/assets/notices/20260703-suncheon-mugunghwa.svg',
  '/NIMBYRAILTABLE/assets/notices/20260703-suncheon-mugunghwa-full.svg',
  '/NIMBYRAILTABLE/assets/notices/20260703-honam-ktx.svg',
  '/NIMBYRAILTABLE/assets/notices/20260703-honam-ktx-full.svg',
  '/NIMBYRAILTABLE/assets/notices/20260710-major-revision.svg',
  '/NIMBYRAILTABLE/assets/notices/20260710-major-revision-summary.svg',
  '/NIMBYRAILTABLE/assets/notices/20260712-southern-inland.svg',
  '/NIMBYRAILTABLE/assets/notices/20260712-southern-inland-summary.svg',
  '/NIMBYRAILTABLE/assets/notices/20260717-regional-expansion.svg',
  '/NIMBYRAILTABLE/assets/notices/20260717-regional-expansion-summary.svg',
  '/NIMBYRAILTABLE/assets/notices/20260718-taebaek-adjustments.svg',
  '/NIMBYRAILTABLE/assets/notices/20260718-mugunghwa-1360.svg',
  '/NIMBYRAILTABLE/assets/notices/20260723-conflict-corrections.svg',
  '/NIMBYRAILTABLE/assets/notices/20260729-mugunghwa.svg',
  '/NIMBYRAILTABLE/assets/notices/20260729-mugunghwa-summary.svg',
  '/NIMBYRAILTABLE/assets/notices/20260731-regional-revision.svg',
  '/NIMBYRAILTABLE/assets/notices/20260731-regional-revision-summary.svg',
  '/NIMBYRAILTABLE/assets/notices/20260731-gyeongbuk-loop.svg',
  '/NIMBYRAILTABLE/assets/notices/20260731-gyeongbuk-loop-summary.svg',
  '/NIMBYRAILTABLE/assets/notices/20260801-gyooe-loop.svg',
  '/NIMBYRAILTABLE/assets/notices/20260801-gyooe-loop-summary.svg',
  '/NIMBYRAILTABLE/assets/notices/20260802-taebaek.svg',
  '/NIMBYRAILTABLE/assets/notices/20260802-taebaek-summary.svg',
  '/NIMBYRAILTABLE/assets/notices/20260803-jamsil-mokpo-srt-expansion.svg',
  '/NIMBYRAILTABLE/assets/notices/20260911-north-formal-summary.svg',
  '/NIMBYRAILTABLE/assets/notices/20260911-north-formal.svg',
  '/NIMBYRAILTABLE/assets/notices/20260924-gangseo-eunpyeong-revision.svg',
  '/NIMBYRAILTABLE/assets/notices/20261008-gonam-itx-summary.svg',
  '/NIMBYRAILTABLE/assets/notices/20261023-metro-revision.svg',
  '/NIMBYRAILTABLE/assets/notices/20261008-gonam-itx.svg',
  '/NIMBYRAILTABLE/assets/notices/20261027-service-update.svg',
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS.filter(path =>
      path !== ACTIVE_INCIDENT_PLAN || Date.now() < ACTIVE_INCIDENT_EXPIRES)))
  );
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(async () => {
        if(Date.now() < ACTIVE_INCIDENT_EXPIRES)return;
        const cache=await caches.open(CACHE_NAME);
        for(const request of await cache.keys())
          if(new URL(request.url).pathname===ACTIVE_INCIDENT_PLAN)await cache.delete(request);
      })
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', e => {
  if(e.data?.type!=='PURGE_ACTIVE_INCIDENT_PLAN'||Date.now()<ACTIVE_INCIDENT_EXPIRES)return;
  e.waitUntil(caches.open(CACHE_NAME).then(async cache => {
    for(const request of await cache.keys())
      if(new URL(request.url).pathname===ACTIVE_INCIDENT_PLAN)await cache.delete(request);
  }));
});

// 우리 앱 파일(ASSETS)만 네트워크 우선으로 캐싱.
// 외부 리소스(구글 폰트 등)는 캐시에 절대 저장하지 않고 그대로 통과시켜
// 캐시가 무한정 불어나는 것을 방지한다.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;

  const url = new URL(e.request.url);
  const isOwnAsset = url.origin === self.location.origin
    && ASSETS.some(a => url.pathname === a || url.pathname.endsWith(a.replace('/NIMBYRAILTABLE/', '/NIMBYRAILTABLE/')));

  if (!isOwnAsset) {
    // 외부 리소스(폰트 등): 캐시 저장 없이 그냥 네트워크로 패스
    return;
  }
  if (url.pathname === ACTIVE_INCIDENT_PLAN && Date.now() >= ACTIVE_INCIDENT_EXPIRES) return;

  e.respondWith(
    fetch(e.request)
      .then(res => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(c => c.put(e.request, clone));
        }
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});

// 알림 처리
self.addEventListener('message', e => {
  if (e.data === 'skipWaiting') {
    self.skipWaiting();
    return;
  }
  if (e.data && e.data.type === 'SHOW_NOTIFICATION') {
    const { title, body, tag } = e.data;
    self.registration.showNotification(title || '🔔 님비레일 알람', {
      body: body || '',
      icon: '/NIMBYRAILTABLE/assets/icons/icon-192.png',
      badge: '/NIMBYRAILTABLE/assets/icons/icon-192.png',
      vibrate: [200, 100, 200],
      requireInteraction: false,
      tag: tag || 'nimbirail-20260719013510alarm',
    });
  }
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      for (const client of list) {
        if (client.url.includes('NIMBYRAILTABLE') && 'focus' in client)
          return client.focus();
      }
      if (clients.openWindow)
        return clients.openWindow('/NIMBYRAILTABLE/');
    })
  );
});
