import type { LanguageCode } from './types';

export const EN_WEB_EXTRA = {
  web_manager_access: 'Manager Access',
  web_pending_schedule_changes: 'Pending Schedule Changes',
  web_multi_person_overlaps: 'Multi-Person Overlaps',
  web_unread_shift_alerts: 'Unread Shift Alerts',
  web_view_all: 'View all',
  web_status_updates_empty:
    'Status updates from shift approvals, denials, and fairness rebalancing will appear here.',
  web_unassigned: 'Unassigned',
  web_overlap_count_short: 'Overlap ({count})',
  web_shift_singular: 'shift',
  web_shift_plural: 'shifts',
  web_calc_net_hours: 'Calculated Net Worked Hours',
  web_unit_hours: 'hours',
  web_requested_by: 'Requested by {name}',
  web_hours_load: '{hours}h load',
  web_reason_prefix: 'Reason:',
  web_unassigned_blank: 'Unassigned (Blank)',
  web_unassigned_left_blank: 'Unassigned (Left Blank)',
  web_open_unassigned_label: 'Open (Unassigned)',
  web_change_requested: 'Change requested',
  web_assigned_staff_col: 'Assigned Staff',
  web_banner_week_synced_detail:
    'Synced week of {week}: {assigned} assigned, {open} open slot(s), {cleaned} cleaned, {resolved} overlap(s) resolved.',
  web_banner_week_all_synced:
    'All non-overlapping shift slots for the week of {week} are already synced.',
  web_banner_week_resolved_synced:
    'Resolved {count} overlap(s) by fairness; all non-overlapping slots for the week of {week} are synced.',
  web_banner_avail_for_slot: 'Submitted availability for "{title}" ({date}).',
  web_banner_updated_shift_synced:
    'Updated "{title}" ({date} {start}–{end}) for {name} and synced.',
  web_banner_left_open_synced:
    'Left "{title}" ({date} {start}–{end}) open and synced.',
  web_banner_removed_shift_synced:
    'Removed shift "{title}" ({date}) and synced open timeline.',
  web_notif_test_title: 'Shift Status Alert Test',
  web_notif_test_body: 'Live push notifications are active for {name}.',
} as const;

export type WebExtraKey = keyof typeof EN_WEB_EXTRA;

export const WEB_EXTRA_TRANSLATIONS: Record<LanguageCode, Record<WebExtraKey, string>> = {
  en: EN_WEB_EXTRA,

  'zh-Hant': {
    web_manager_access: '管理員權限',
    web_pending_schedule_changes: '待審核班表變更',
    web_multi_person_overlaps: '多人重疊班次',
    web_unread_shift_alerts: '未讀班表通知',
    web_view_all: '查看全部',
    web_status_updates_empty: '核准、拒絕與公平性調班後的狀態更新將顯示於此。',
    web_unassigned: '未指派',
    web_overlap_count_short: '重疊 ({count})',
    web_shift_singular: '個班次',
    web_shift_plural: '個班次',
    web_calc_net_hours: '計算淨工時',
    web_unit_hours: '小時',
    web_requested_by: '由 {name} 提出申請',
    web_hours_load: '累計 {hours}h',
    web_reason_prefix: '原因：',
    web_unassigned_blank: '未指派（空白）',
    web_unassigned_left_blank: '未指派（留白）',
    web_open_unassigned_label: '開放（未指派）',
    web_change_requested: '已申請變更',
    web_assigned_staff_col: '指派人員',
    web_banner_week_synced_detail:
      '已同步 {week} 當週：{assigned} 個已指派、{open} 個開放時段、清除 {cleaned} 個、解決 {resolved} 個重疊。',
    web_banner_week_all_synced: '{week} 當週所有不重疊班表時段均已同步。',
    web_banner_week_resolved_synced:
      '已依公平性解決 {count} 個重疊；{week} 當週所有不重疊時段已同步。',
    web_banner_avail_for_slot: '已提交「{title}」（{date}）的可排班時段。',
    web_banner_updated_shift_synced:
      '已更新 {name} 的「{title}」（{date} {start}–{end}）並同步。',
    web_banner_left_open_synced: '已將「{title}」（{date} {start}–{end}）設為開放並同步。',
    web_banner_removed_shift_synced: '已移除班次「{title}」（{date}）並同步開放時間軸。',
    web_notif_test_title: '班表狀態推播測試',
    web_notif_test_body: '{name} 的即時推播通知已啟用。',
  },

  'zh-Hans': {
    web_manager_access: '管理员权限',
    web_pending_schedule_changes: '待审批排班变更',
    web_multi_person_overlaps: '多人重叠班次',
    web_unread_shift_alerts: '未读班次提醒',
    web_view_all: '查看全部',
    web_status_updates_empty: '审批、拒绝与公平性调班后的状态更新将显示在此处。',
    web_unassigned: '未指派',
    web_overlap_count_short: '重叠 ({count})',
    web_shift_singular: '个班次',
    web_shift_plural: '个班次',
    web_calc_net_hours: '计算净工时',
    web_unit_hours: '小时',
    web_requested_by: '由 {name} 提交申请',
    web_hours_load: '累计 {hours}h',
    web_reason_prefix: '原因：',
    web_unassigned_blank: '未指派（空白）',
    web_unassigned_left_blank: '未指派（留白）',
    web_open_unassigned_label: '开放（未指派）',
    web_change_requested: '已申请变更',
    web_assigned_staff_col: '指派员工',
    web_banner_week_synced_detail:
      '已同步 {week} 当周：{assigned} 个已指派、{open} 个开放时段、清理 {cleaned} 个、解决 {resolved} 个重叠。',
    web_banner_week_all_synced: '{week} 当周所有不重叠班次时段均已同步。',
    web_banner_week_resolved_synced:
      '已按公平性解决 {count} 个重叠；{week} 当周所有不重叠时段已同步。',
    web_banner_avail_for_slot: '已提交“{title}”（{date}）的可排班时段。',
    web_banner_updated_shift_synced:
      '已更新 {name} 的“{title}”（{date} {start}–{end}）并同步。',
    web_banner_left_open_synced: '已将“{title}”（{date} {start}–{end}）设为开放并同步。',
    web_banner_removed_shift_synced: '已移除班次“{title}”（{date}）并同步开放时间线。',
    web_notif_test_title: '班次状态推送测试',
    web_notif_test_body: '{name} 的实时推送通知已开启。',
  },

  ja: {
    web_manager_access: '管理者権限',
    web_pending_schedule_changes: '承認待ちシフト変更',
    web_multi_person_overlaps: '複数人重複',
    web_unread_shift_alerts: '未読シフト通知',
    web_view_all: 'すべて見る',
    web_status_updates_empty: '承認・却下・公平再調整のステータス更新がここに表示されます。',
    web_unassigned: '未割り当て',
    web_overlap_count_short: '重複 ({count})',
    web_shift_singular: '件',
    web_shift_plural: '件',
    web_calc_net_hours: '計算済み実働時間',
    web_unit_hours: '時間',
    web_requested_by: '申請者: {name}',
    web_hours_load: '{hours}h 負荷',
    web_reason_prefix: '理由：',
    web_unassigned_blank: '未割り当て（空き）',
    web_unassigned_left_blank: '未割り当て（空き枠）',
    web_open_unassigned_label: '空き（未割り当て）',
    web_change_requested: '変更申請中',
    web_assigned_staff_col: '担当スタッフ',
    web_banner_week_synced_detail:
      '{week} の週を同期：{assigned} 件割り当て、{open} 件空き、{cleaned} 件整理、{resolved} 件の重複を解消。',
    web_banner_week_all_synced: '{week} の週の重複なしスロットはすべて同期済みです。',
    web_banner_week_resolved_synced:
      '公平性により {count} 件の重複を解消し、{week} の週を同期しました。',
    web_banner_avail_for_slot: '「{title}」（{date}）の希望シフトを提出しました。',
    web_banner_updated_shift_synced:
      '{name} の「{title}」（{date} {start}–{end}）を更新して同期しました。',
    web_banner_left_open_synced: '「{title}」（{date} {start}–{end}）を空き枠として同期しました。',
    web_banner_removed_shift_synced:
      'シフト「{title}」（{date}）を削除し、空きタイムラインを同期しました。',
    web_notif_test_title: 'シフト通知テスト',
    web_notif_test_body: '{name} さんのリアルタイム通知は有効です。',
  },

  ko: {
    web_manager_access: '관리자 권한',
    web_pending_schedule_changes: '승인 대기 일정 변경',
    web_multi_person_overlaps: '다중 인원 중복',
    web_unread_shift_alerts: '읽지 않은 근무 알림',
    web_view_all: '모두 보기',
    web_status_updates_empty: '승인, 거절 및 공정성 재조정 상태 업데이트가 여기에 표시됩니다.',
    web_unassigned: '미배정',
    web_overlap_count_short: '중복 ({count})',
    web_shift_singular: '건',
    web_shift_plural: '건',
    web_calc_net_hours: '계산된 순 근무 시간',
    web_unit_hours: '시간',
    web_requested_by: '요청자: {name}',
    web_hours_load: '{hours}h 부하',
    web_reason_prefix: '사유:',
    web_unassigned_blank: '미배정 (공석)',
    web_unassigned_left_blank: '미배정 (공석 유지)',
    web_open_unassigned_label: '공석 (미배정)',
    web_change_requested: '변경 요청됨',
    web_assigned_staff_col: '배정 직원',
    web_banner_week_synced_detail:
      '{week} 주 동기화 완료: 배정 {assigned}건, 공석 {open}건, 정리 {cleaned}건, 중복 {resolved}건 해결.',
    web_banner_week_all_synced: '{week} 주의 모든 겹침 없는 슬롯이 이미 동기화되었습니다.',
    web_banner_week_resolved_synced:
      '공정성으로 중복 {count}건을 해결하고 {week} 주를 동기화했습니다.',
    web_banner_avail_for_slot: '"{title}" ({date}) 가능 시간을 제출했습니다.',
    web_banner_updated_shift_synced:
      '{name}님의 "{title}" ({date} {start}–{end}) 일정을 업데이트하고 동기화했습니다.',
    web_banner_left_open_synced:
      '"{title}" ({date} {start}–{end}) 일정을 공석으로 유지하고 동기화했습니다.',
    web_banner_removed_shift_synced:
      '"{title}" ({date}) 근무를 삭제하고 공석 타임라인을 동기화했습니다.',
    web_notif_test_title: '근무 상태 알림 테스트',
    web_notif_test_body: '{name}님의 실시간 푸시 알림이 활성화되어 있습니다.',
  },

  es: {
    web_manager_access: 'Acceso de Gerente',
    web_pending_schedule_changes: 'Cambios de Horario Pendientes',
    web_multi_person_overlaps: 'Solapamientos Múltiples',
    web_unread_shift_alerts: 'Alertas Sin Leer',
    web_view_all: 'Ver todo',
    web_status_updates_empty:
      'Las actualizaciones de aprobaciones, rechazos y reequilibrios aparecerán aquí.',
    web_unassigned: 'Sin asignar',
    web_overlap_count_short: 'Solapamiento ({count})',
    web_shift_singular: 'turno',
    web_shift_plural: 'turnos',
    web_calc_net_hours: 'Horas Netas Calculadas',
    web_unit_hours: 'horas',
    web_requested_by: 'Solicitado por {name}',
    web_hours_load: 'carga de {hours}h',
    web_reason_prefix: 'Motivo:',
    web_unassigned_blank: 'Sin asignar (Abierto)',
    web_unassigned_left_blank: 'Sin asignar (Dejado abierto)',
    web_open_unassigned_label: 'Abierto (Sin asignar)',
    web_change_requested: 'Cambio solicitado',
    web_assigned_staff_col: 'Personal Asignado',
    web_banner_week_synced_detail:
      'Semana {week} sincronizada: {assigned} asignado(s), {open} abierto(s), {cleaned} limpiado(s), {resolved} solapamiento(s) resuelto(s).',
    web_banner_week_all_synced:
      'Todas las franjas sin solapamientos de la semana {week} ya están sincronizadas.',
    web_banner_week_resolved_synced:
      'Se resolvieron {count} solapamiento(s) por equidad y se sincronizó la semana {week}.',
    web_banner_avail_for_slot: 'Disponibilidad enviada para "{title}" ({date}).',
    web_banner_updated_shift_synced:
      'Turno "{title}" ({date} {start}–{end}) actualizado para {name} y sincronizado.',
    web_banner_left_open_synced:
      'Turno "{title}" ({date} {start}–{end}) dejado abierto y sincronizado.',
    web_banner_removed_shift_synced:
      'Turno "{title}" ({date}) eliminado y línea temporal sincronizada.',
    web_notif_test_title: 'Prueba de Alerta de Turno',
    web_notif_test_body: 'Las notificaciones en vivo están activas para {name}.',
  },

  de: {
    web_manager_access: 'Manager-Zugriff',
    web_pending_schedule_changes: 'Ausstehende Planänderungen',
    web_multi_person_overlaps: 'Mehrfachüberschneidungen',
    web_unread_shift_alerts: 'Ungelesene Meldungen',
    web_view_all: 'Alle ansehen',
    web_status_updates_empty:
      'Statusmeldungen zu Genehmigungen, Ablehnungen und Fairness-Ausgleich erscheinen hier.',
    web_unassigned: 'Nicht zugewiesen',
    web_overlap_count_short: 'Konflikt ({count})',
    web_shift_singular: 'Schicht',
    web_shift_plural: 'Schichten',
    web_calc_net_hours: 'Berechnete Nettoarbeitszeit',
    web_unit_hours: 'Stunden',
    web_requested_by: 'Angefragt von {name}',
    web_hours_load: '{hours}h Last',
    web_reason_prefix: 'Grund:',
    web_unassigned_blank: 'Nicht zugewiesen (Offen)',
    web_unassigned_left_blank: 'Nicht zugewiesen (Frei)',
    web_open_unassigned_label: 'Offen (Nicht zugewiesen)',
    web_change_requested: 'Änderung angefragt',
    web_assigned_staff_col: 'Zugewiesenes Personal',
    web_banner_week_synced_detail:
      'Woche {week} synchronisiert: {assigned} zugewiesen, {open} offen, {cleaned} bereinigt, {resolved} Überschneidung(en) gelöst.',
    web_banner_week_all_synced:
      'Alle überschneidungsfreien Slots für Woche {week} sind bereits synchronisiert.',
    web_banner_week_resolved_synced:
      '{count} Überschneidung(en) fair gelöst und Woche {week} synchronisiert.',
    web_banner_avail_for_slot: 'Verfügbarkeit für „{title}“ ({date}) eingereicht.',
    web_banner_updated_shift_synced:
      '„{title}“ ({date} {start}–{end}) für {name} aktualisiert und synchronisiert.',
    web_banner_left_open_synced:
      '„{title}“ ({date} {start}–{end}) offen gelassen und synchronisiert.',
    web_banner_removed_shift_synced:
      'Schicht „{title}“ ({date}) entfernt und Zeitachse synchronisiert.',
    web_notif_test_title: 'Schichtstatus-Testmeldung',
    web_notif_test_body: 'Live-Push-Benachrichtigungen sind für {name} aktiv.',
  },

  fr: {
    web_manager_access: 'Accès Responsable',
    web_pending_schedule_changes: 'Modifications en attente',
    web_multi_person_overlaps: 'Chevauchements multiples',
    web_unread_shift_alerts: 'Alertes non lues',
    web_view_all: 'Tout voir',
    web_status_updates_empty:
      'Les mises à jour d’approbations, refus et rééquilibrages apparaîtront ici.',
    web_unassigned: 'Non attribué',
    web_overlap_count_short: 'Conflit ({count})',
    web_shift_singular: 'garde',
    web_shift_plural: 'gardes',
    web_calc_net_hours: 'Heures nettes calculées',
    web_unit_hours: 'heures',
    web_requested_by: 'Demandé par {name}',
    web_hours_load: 'charge {hours}h',
    web_reason_prefix: 'Motif :',
    web_unassigned_blank: 'Non attribué (Libre)',
    web_unassigned_left_blank: 'Non attribué (Laissé ouvert)',
    web_open_unassigned_label: 'Ouvert (Non attribué)',
    web_change_requested: 'Modification demandée',
    web_assigned_staff_col: 'Personnel attribué',
    web_banner_week_synced_detail:
      'Semaine {week} synchronisée : {assigned} attribuée(s), {open} ouverte(s), {cleaned} nettoyée(s), {resolved} conflit(s) résolu(s).',
    web_banner_week_all_synced:
      'Tous les créneaux sans conflit de la semaine du {week} sont déjà synchronisés.',
    web_banner_week_resolved_synced:
      '{count} chevauchement(s) résolu(s) par équité et semaine du {week} synchronisée.',
    web_banner_avail_for_slot: 'Disponibilité soumise pour « {title} » ({date}).',
    web_banner_updated_shift_synced:
      'Garde « {title} » ({date} {start}–{end}) mise à jour pour {name} et synchronisée.',
    web_banner_left_open_synced:
      'Garde « {title} » ({date} {start}–{end}) laissée ouverte et synchronisée.',
    web_banner_removed_shift_synced:
      'Garde « {title} » ({date}) supprimée et créneaux ouverts synchronisés.',
    web_notif_test_title: 'Test d’alerte de garde',
    web_notif_test_body: 'Les notifications push en direct sont actives pour {name}.',
  },

  pt: {
    web_manager_access: 'Acesso de Gestor',
    web_pending_schedule_changes: 'Alterações Pendentes',
    web_multi_person_overlaps: 'Sobreposições Múltiplas',
    web_unread_shift_alerts: 'Alertas Não Lidos',
    web_view_all: 'Ver tudo',
    web_status_updates_empty:
      'Atualizações de aprovações, recusas e reequilíbrios aparecerão aqui.',
    web_unassigned: 'Não atribuído',
    web_overlap_count_short: 'Conflito ({count})',
    web_shift_singular: 'turno',
    web_shift_plural: 'turnos',
    web_calc_net_hours: 'Horas Líquidas Calculadas',
    web_unit_hours: 'horas',
    web_requested_by: 'Solicitado por {name}',
    web_hours_load: 'carga {hours}h',
    web_reason_prefix: 'Motivo:',
    web_unassigned_blank: 'Não atribuído (Aberto)',
    web_unassigned_left_blank: 'Não atribuído (Deixado aberto)',
    web_open_unassigned_label: 'Aberto (Não atribuído)',
    web_change_requested: 'Alteração solicitada',
    web_assigned_staff_col: 'Membro Atribuído',
    web_banner_week_synced_detail:
      'Semana {week} sincronizada: {assigned} atribuído(s), {open} aberto(s), {cleaned} limpo(s), {resolved} conflito(s) resolvido(s).',
    web_banner_week_all_synced:
      'Todas as vagas sem sobreposição da semana de {week} já estão sincronizadas.',
    web_banner_week_resolved_synced:
      'Resolvido(s) {count} conflito(s) por equidade e semana {week} sincronizada.',
    web_banner_avail_for_slot: 'Disponibilidade enviada para "{title}" ({date}).',
    web_banner_updated_shift_synced:
      'Turno "{title}" ({date} {start}–{end}) atualizado para {name} e sincronizado.',
    web_banner_left_open_synced:
      'Turno "{title}" ({date} {start}–{end}) deixado aberto e sincronizado.',
    web_banner_removed_shift_synced:
      'Turno "{title}" ({date}) removido e linha do tempo sincronizada.',
    web_notif_test_title: 'Teste de Alerta de Turno',
    web_notif_test_body: 'Notificações push em tempo real estão ativas para {name}.',
  },

  it: {
    web_manager_access: 'Accesso Manager',
    web_pending_schedule_changes: 'Modifiche Turni in Attesa',
    web_multi_person_overlaps: 'Sovrapposizioni Multiple',
    web_unread_shift_alerts: 'Avvisi Non Letti',
    web_view_all: 'Vedi tutto',
    web_status_updates_empty:
      'Gli aggiornamenti su approvazioni, rifiuti e riequilibri appariranno qui.',
    web_unassigned: 'Non assegnato',
    web_overlap_count_short: 'Conflitto ({count})',
    web_shift_singular: 'turno',
    web_shift_plural: 'turni',
    web_calc_net_hours: 'Ore Nette Calcolate',
    web_unit_hours: 'ore',
    web_requested_by: 'Richiesto da {name}',
    web_hours_load: 'carico {hours}h',
    web_reason_prefix: 'Motivo:',
    web_unassigned_blank: 'Non assegnato (Aperto)',
    web_unassigned_left_blank: 'Non assegnato (Lasciato aperto)',
    web_open_unassigned_label: 'Aperto (Non assegnato)',
    web_change_requested: 'Modifica richiesta',
    web_assigned_staff_col: 'Personale Assegnato',
    web_banner_week_synced_detail:
      'Settimana {week} sincronizzata: {assigned} assegnati, {open} aperti, {cleaned} rimossi, {resolved} conflitti risolti.',
    web_banner_week_all_synced:
      'Tutte le fasce senza sovrapposizioni per la settimana {week} sono già sincronizzate.',
    web_banner_week_resolved_synced:
      'Risolti {count} conflitti per equità e settimana {week} sincronizzata.',
    web_banner_avail_for_slot: 'Disponibilità inviata per "{title}" ({date}).',
    web_banner_updated_shift_synced:
      'Aggiornato "{title}" ({date} {start}–{end}) per {name} e sincronizzato.',
    web_banner_left_open_synced:
      'Lasciato "{title}" ({date} {start}–{end}) aperto e sincronizzato.',
    web_banner_removed_shift_synced:
      'Turno "{title}" ({date}) rimosso e timeline sincronizzata.',
    web_notif_test_title: 'Test Avviso Stato Turno',
    web_notif_test_body: 'Le notifiche push in tempo reale sono attive per {name}.',
  },

  vi: {
    web_manager_access: 'Quyền Quản Lý',
    web_pending_schedule_changes: 'Yêu Cầu Đổi Lịch Chờ Duyệt',
    web_multi_person_overlaps: 'Ca Trùng Nhiều Người',
    web_unread_shift_alerts: 'Thông Báo Chưa Đọc',
    web_view_all: 'Xem tất cả',
    web_status_updates_empty:
      'Cập nhật trạng thái từ duyệt ca, từ chối và cân bằng công bằng sẽ xuất hiện tại đây.',
    web_unassigned: 'Chưa giao',
    web_overlap_count_short: 'Trùng ({count})',
    web_shift_singular: 'ca',
    web_shift_plural: 'ca',
    web_calc_net_hours: 'Số Giờ Làm Thực Tế Tính Được',
    web_unit_hours: 'giờ',
    web_requested_by: 'Yêu cầu bởi {name}',
    web_hours_load: 'tải {hours}h',
    web_reason_prefix: 'Lý do:',
    web_unassigned_blank: 'Chưa giao (Trống)',
    web_unassigned_left_blank: 'Chưa giao (Để Trống)',
    web_open_unassigned_label: 'Mở (Chưa giao)',
    web_change_requested: 'Đã yêu cầu đổi',
    web_assigned_staff_col: 'Nhân Viên Được Giao',
    web_banner_week_synced_detail:
      'Đã đồng bộ tuần {week}: giao {assigned}, trống {open}, dọn {cleaned}, giải quyết {resolved} ca trùng.',
    web_banner_week_all_synced: 'Mọi khung ca không trùng của tuần {week} đã được đồng bộ.',
    web_banner_week_resolved_synced:
      'Đã giải quyết {count} ca trùng theo công bằng và đồng bộ tuần {week}.',
    web_banner_avail_for_slot: 'Đã gửi lịch rảnh cho "{title}" ({date}).',
    web_banner_updated_shift_synced:
      'Đã cập nhật "{title}" ({date} {start}–{end}) cho {name} và đồng bộ.',
    web_banner_left_open_synced: 'Đã để trống "{title}" ({date} {start}–{end}) và đồng bộ.',
    web_banner_removed_shift_synced: 'Đã xóa ca "{title}" ({date}) và đồng bộ lại lịch trống.',
    web_notif_test_title: 'Thử Nghiệm Thông Báo Ca',
    web_notif_test_body: 'Thông báo đẩy trực tiếp đang bật cho {name}.',
  },

  th: {
    web_manager_access: 'สิทธิ์ผู้จัดการ',
    web_pending_schedule_changes: 'คำขอเปลี่ยนตารางรออนุมัติ',
    web_multi_person_overlaps: 'การซ้อนทับหลายคน',
    web_unread_shift_alerts: 'แจ้งเตือนกะที่ยังไม่อ่าน',
    web_view_all: 'ดูทั้งหมด',
    web_status_updates_empty:
      'การอัปเดตสถานะจากการอนุมัติ ปฏิเสธ และปรับสมดุลความเป็นธรรมจะแสดงที่นี่',
    web_unassigned: 'ยังไม่มอบหมาย',
    web_overlap_count_short: 'ซ้อนทับ ({count})',
    web_shift_singular: 'กะ',
    web_shift_plural: 'กะ',
    web_calc_net_hours: 'ชั่วโมงทำงานสุทธิที่คำนวณได้',
    web_unit_hours: 'ชั่วโมง',
    web_requested_by: 'ร้องขอโดย {name}',
    web_hours_load: 'ภาระ {hours}ชม.',
    web_reason_prefix: 'เหตุผล:',
    web_unassigned_blank: 'ยังไม่มอบหมาย (ว่าง)',
    web_unassigned_left_blank: 'ยังไม่มอบหมาย (เว้นว่าง)',
    web_open_unassigned_label: 'ว่าง (ยังไม่มอบหมาย)',
    web_change_requested: 'ขอเปลี่ยนแปลงแล้ว',
    web_assigned_staff_col: 'พนักงานที่รับผิดชอบ',
    web_banner_week_synced_detail:
      'ซิงค์สัปดาห์ {week} แล้ว: มอบหมาย {assigned}, ช่องว่าง {open}, ล้าง {cleaned}, แก้ซ้อนทับ {resolved} รายการ',
    web_banner_week_all_synced: 'ช่วงกะที่ไม่ซ้อนทับทั้งหมดของสัปดาห์ {week} ซิงค์แล้ว',
    web_banner_week_resolved_synced:
      'แก้การซ้อนทับ {count} รายการตามความเป็นธรรมและซิงค์สัปดาห์ {week} แล้ว',
    web_banner_avail_for_slot: 'ส่งเวลาว่างสำหรับ "{title}" ({date}) แล้ว',
    web_banner_updated_shift_synced:
      'อัปเดต "{title}" ({date} {start}–{end}) ให้ {name} และซิงค์แล้ว',
    web_banner_left_open_synced: 'เว้น "{title}" ({date} {start}–{end}) เป็นว่างและซิงค์แล้ว',
    web_banner_removed_shift_synced: 'ลบกะ "{title}" ({date}) และซิงค์ไทม์ไลน์ว่างแล้ว',
    web_notif_test_title: 'ทดสอบการแจ้งเตือนสถานะกะ',
    web_notif_test_body: 'การแจ้งเตือนแบบเรียลไทม์ทำงานอยู่สำหรับ {name}',
  },

  id: {
    web_manager_access: 'Akses Manajer',
    web_pending_schedule_changes: 'Perubahan Jadwal Menunggu',
    web_multi_person_overlaps: 'Tumpang Tindih Multi-Orang',
    web_unread_shift_alerts: 'Peringatan Shift Belum Dibaca',
    web_view_all: 'Lihat semua',
    web_status_updates_empty:
      'Pembaruan status dari persetujuan, penolakan, dan penyeimbangan akan muncul di sini.',
    web_unassigned: 'Belum ditetapkan',
    web_overlap_count_short: 'Tumpang tindih ({count})',
    web_shift_singular: 'shift',
    web_shift_plural: 'shift',
    web_calc_net_hours: 'Total Jam Kerja Bersih',
    web_unit_hours: 'jam',
    web_requested_by: 'Diajukan oleh {name}',
    web_hours_load: 'beban {hours}j',
    web_reason_prefix: 'Alasan:',
    web_unassigned_blank: 'Belum ditetapkan (Kosong)',
    web_unassigned_left_blank: 'Belum ditetapkan (Dibiarkan Kosong)',
    web_open_unassigned_label: 'Terbuka (Belum Ditetapkan)',
    web_change_requested: 'Perubahan diajukan',
    web_assigned_staff_col: 'Staf Ditetapkan',
    web_banner_week_synced_detail:
      'Minggu {week} disinkronkan: {assigned} ditetapkan, {open} terbuka, {cleaned} dibersihkan, {resolved} tumpang tindih diselesaikan.',
    web_banner_week_all_synced:
      'Semua slot shift tanpa tumpang tindih untuk minggu {week} sudah disinkronkan.',
    web_banner_week_resolved_synced:
      'Menyelesaikan {count} tumpang tindih secara adil dan menyinkronkan minggu {week}.',
    web_banner_avail_for_slot: 'Mengirim ketersediaan untuk "{title}" ({date}).',
    web_banner_updated_shift_synced:
      'Memperbarui "{title}" ({date} {start}–{end}) untuk {name} dan disinkronkan.',
    web_banner_left_open_synced:
      'Membiarkan "{title}" ({date} {start}–{end}) terbuka dan disinkronkan.',
    web_banner_removed_shift_synced:
      'Menghapus shift "{title}" ({date}) dan menyinkronkan lini masa terbuka.',
    web_notif_test_title: 'Uji Peringatan Status Shift',
    web_notif_test_body: 'Notifikasi push langsung aktif untuk {name}.',
  },
};
