import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { ConfirmSubmit } from "@/components/admin/ConfirmSubmit";
import {
  updateStudent,
  deleteStudent,
  addLesson,
  deleteLesson,
  addJournal,
  deleteJournal,
  addMaterial,
  deleteStudentMaterial,
  setLessonStatus,
  addFamilyMember,
  deleteFamilyMember,
  addPurchase,
  deletePurchase,
} from "@/lib/admin/ops-actions";

const fmt = (n: number) => n.toLocaleString("ru-RU") + " ₽";

const TABS = [
  { key: "lessons", label: "Расписание" },
  { key: "journal", label: "Журнал" },
  { key: "packages", label: "Пакеты и оплаты" },
  { key: "materials", label: "Материалы" },
  { key: "profile", label: "Профиль и семья" },
];

export default async function StudentDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const [{ id }, { tab }] = await Promise.all([params, searchParams]);
  const activeTab = tab && TABS.some((t) => t.key === tab) ? tab : "lessons";

  const [student, packages] = await Promise.all([
    prisma.user.findUnique({
      where: { id },
      include: {
        lessons: { orderBy: [{ date: "asc" }, { order: "asc" }], include: { member: true, teacher: true } },
        family: { orderBy: [{ isSelf: "desc" }, { order: "asc" }] },
        purchases: { orderBy: { createdAt: "desc" } },
        journal: { orderBy: { order: "asc" } },
        materials: { orderBy: { order: "asc" } },
        payments: { orderBy: { createdAt: "desc" } },
      },
    }),
    prisma.package.findMany({ orderBy: { order: "asc" } }),
  ]);

  if (!student || student.role !== "student") notFound();

  const lessonsLeft = student.purchases.reduce(
    (sum, p) => sum + Math.max(0, p.lessonsTotal - p.lessonsUsed),
    0
  );
  const upcomingCount = student.lessons.filter((l) => l.status !== "done" && l.status !== "canceled").length;
  const paidSum = student.payments
    .filter((p) => p.status === "paid")
    .reduce((sum, p) => sum + p.amount, 0);

  return (
    <>
      <div className="admin__head">
        <div>
          <h1>{student.name}</h1>
          <p className="admin__sub">
            {student.email}
            {student.phone ? ` · ${student.phone}` : ""}
            {student.packageName ? ` · пакет «${student.packageName}»` : ""}
          </p>
        </div>
        <Link className="btn btn--soft btn--sm" href="/admin/students">← К списку</Link>
      </div>

      {/* KPI-шапка ученика */}
      <div className="adash" style={{ marginBottom: 20 }}>
        <div className="adash__card">
          <div className="adash__num" style={{ color: lessonsLeft <= 1 && student.purchases.length > 0 ? "var(--danger)" : undefined }}>
            {lessonsLeft}
          </div>
          <span className="muted">занятий осталось</span>
        </div>
        <div className="adash__card">
          <div className="adash__num">{upcomingCount}</div>
          <span className="muted">запланировано</span>
        </div>
        <div className="adash__card">
          <div className="adash__num">{student.journal.length}</div>
          <span className="muted">записей в журнале</span>
        </div>
        <div className="adash__card">
          <div className="adash__num" style={{ fontSize: 26 }}>{fmt(paidSum)}</div>
          <span className="muted">оплачено всего</span>
        </div>
      </div>

      {/* Вкладки карточки */}
      <div className="afilter">
        <div className="afilter__tabs">
          {TABS.map((t) => {
            const count =
              t.key === "lessons" ? student.lessons.length :
              t.key === "journal" ? student.journal.length :
              t.key === "packages" ? student.purchases.length :
              t.key === "materials" ? student.materials.length :
              student.family.length;
            return (
              <Link
                key={t.key}
                href={`/admin/students/${id}?tab=${t.key}`}
                className={"atab" + (activeTab === t.key ? " on" : "")}
              >
                {t.label} <span className="atab__n">{count}</span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* ===== ВКЛАДКА: РАСПИСАНИЕ ===== */}
      {activeTab === "lessons" && (
        <div className="awork--split">
          <div>
            <p className="muted" style={{ marginTop: 0, marginBottom: 12, fontSize: 13.5 }}>
              Статус «проведено» списывает одно занятие из пакета, возврат в «план» — возвращает обратно.
            </p>
            <div className="atable-wrap">
              <table className="atable">
                <thead>
                  <tr><th>Дата</th><th>Время</th><th>Тема</th><th>Кто / педагог</th><th>Статус</th><th></th></tr>
                </thead>
                <tbody>
                  {student.lessons.length === 0 && <tr><td colSpan={6} className="muted">Нет занятий</td></tr>}
                  {student.lessons.map((l) => (
                    <tr key={l.id}>
                      <td>{l.dateLabel}</td>
                      <td className="mono-num"><b>{l.time}</b></td>
                      <td>
                        {l.topic}
                        {l.meetingUrl && (
                          <><br /><a href={l.meetingUrl} target="_blank" rel="noreferrer" className="muted" style={{ fontSize: 12 }}>ссылка на урок ↗</a></>
                        )}
                      </td>
                      <td className="muted">
                        {l.member?.name ?? "—"}
                        {l.teacher ? <><br />педагог: {l.teacher.name}</> : null}
                      </td>
                      <td>
                        <div className="row gap8" style={{ flexWrap: "wrap" }}>
                          {[["plan", "план"], ["done", "проведено"], ["canceled", "отменено"]].map(([v, label]) => (
                            <form key={v} action={setLessonStatus.bind(null, id, l.id, v)}>
                              <button className={"btn btn--sm " + (l.status === v ? "btn--accent" : "btn--soft")}>
                                {label}
                              </button>
                            </form>
                          ))}
                        </div>
                        {l.countedAt && <span className="muted" style={{ fontSize: 12 }}>списано из пакета</span>}
                      </td>
                      <td className="actions">
                        <ConfirmSubmit action={deleteLesson.bind(null, id, l.id)} style={{ color: "var(--danger)" }}>×</ConfirmSubmit>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="awork__sticky">
            <div className="acard">
              <h2 style={{ fontSize: 16.5, fontWeight: 700, marginBottom: 14 }}>Добавить занятие</h2>
              <form action={addLesson.bind(null, id)} className="aform" style={{ maxWidth: "none" }}>
                <div className="row2">
                  <div className="field"><label>Дата</label><input className="input" name="dateLabel" placeholder="Чт, 5 июня" required /></div>
                  <div className="field"><label>Время</label><input className="input" name="time" placeholder="19:00" required /></div>
                </div>
                <div className="field"><label>Тема</label><input className="input" name="topic" placeholder="Past Simple" required /></div>
                <div className="field">
                  <label>Статус</label>
                  <select className="input" name="status" defaultValue="plan">
                    <option value="soon">ближайшее</option>
                    <option value="plan">запланировано</option>
                    <option value="done">проведено</option>
                  </select>
                </div>
                <div className="field">
                  <label>Ссылка на созвон (опционально)</label>
                  <input className="input" name="meetingUrl" placeholder="https://meet.google.com/..." />
                </div>
                <div className="aform__actions"><button className="btn btn--accent btn--sm" style={{ width: "100%", justifyContent: "center" }}>+ Добавить занятие</button></div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ===== ВКЛАДКА: ЖУРНАЛ ===== */}
      {activeTab === "journal" && (
        <div className="awork--split">
          <div className="atable-wrap">
            <table className="atable">
              <thead><tr><th>Дата</th><th>Оценка</th><th>Тема</th><th>Комментарий и ДЗ</th><th></th></tr></thead>
              <tbody>
                {student.journal.length === 0 && <tr><td colSpan={5} className="muted">Записей пока нет</td></tr>}
                {student.journal.map((j) => (
                  <tr key={j.id}>
                    <td className="nowrap">{j.date}</td>
                    <td><span className="badge badge--new">{j.mark}</span></td>
                    <td><b>{j.topic}</b></td>
                    <td>
                      <span className="muted">{j.note}</span>
                      {j.homework && (
                        <div style={{ fontSize: 13, marginTop: 4 }}>
                          <b>ДЗ:</b> {j.homework}
                        </div>
                      )}
                    </td>
                    <td className="actions">
                      <ConfirmSubmit action={deleteJournal.bind(null, id, j.id)} style={{ color: "var(--danger)" }}>×</ConfirmSubmit>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="awork__sticky">
            <div className="acard">
              <h2 style={{ fontSize: 16.5, fontWeight: 700, marginBottom: 14 }}>Новая запись в журнал</h2>
              <form action={addJournal.bind(null, id)} className="aform" style={{ maxWidth: "none" }}>
                <div className="row2">
                  <div className="field"><label>Дата</label><input className="input" name="date" placeholder="30 мая" required /></div>
                  <div className="field"><label>Оценка</label><input className="input" name="mark" placeholder="A−" required /></div>
                </div>
                <div className="field"><label>Тема</label><input className="input" name="topic" placeholder="Conditionals" required /></div>
                <div className="field"><label>Комментарий</label><textarea className="input" name="note" rows={2} /></div>
                <div className="field"><label>Домашнее задание</label><textarea className="input" name="homework" rows={2} placeholder="Повторить неправильные глаголы, стр. 14" /></div>
                <div className="aform__actions"><button className="btn btn--accent btn--sm" style={{ width: "100%", justifyContent: "center" }}>+ Добавить запись</button></div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ===== ВКЛАДКА: ПАКЕТЫ И ОПЛАТЫ ===== */}
      {activeTab === "packages" && (
        <div className="awork--split">
          <div>
            <div className="atable-wrap">
              <table className="atable">
                <thead><tr><th>Пакет</th><th>Использовано</th><th>Осталось</th><th>Примечание</th><th></th></tr></thead>
                <tbody>
                  {student.purchases.length === 0 && <tr><td colSpan={5} className="muted">Пакетов нет</td></tr>}
                  {student.purchases.map((p) => {
                    const left = Math.max(0, p.lessonsTotal - p.lessonsUsed);
                    return (
                      <tr key={p.id}>
                        <td><b>{p.packageName}</b></td>
                        <td className="mono-num">{p.lessonsUsed} / {p.lessonsTotal}</td>
                        <td><span className={"badge " + (left <= 1 ? "badge--warn" : "badge--new")}>{left}</span></td>
                        <td className="muted">{p.note ?? "—"}</td>
                        <td className="actions">
                          <ConfirmSubmit action={deletePurchase.bind(null, id, p.id)} confirmText="Удалить пакет?" style={{ color: "var(--danger)" }}>×</ConfirmSubmit>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <h2 style={{ fontSize: 17, fontWeight: 700, margin: "20px 0 12px" }}>История платежей</h2>
            <div className="atable-wrap">
              <table className="atable">
                <thead><tr><th>Пакет</th><th>Сумма</th><th>Статус</th><th>Дата</th></tr></thead>
                <tbody>
                  {student.payments.length === 0 && <tr><td colSpan={4} className="muted">Платежей нет</td></tr>}
                  {student.payments.map((p) => (
                    <tr key={p.id}>
                      <td>{p.packageName} · {p.period}</td>
                      <td className="mono-num"><b>{fmt(p.amount)}</b></td>
                      <td><span className={"badge " + (p.status === "paid" ? "badge--ok" : "")}>{p.status}</span></td>
                      <td className="muted mono-num">{new Date(p.paidAt ?? p.createdAt).toLocaleDateString("ru-RU")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="awork__sticky">
            <div className="acard">
              <h2 style={{ fontSize: 16.5, fontWeight: 700, marginBottom: 14 }}>Начислить пакет</h2>
              <form action={addPurchase.bind(null, id)} className="aform" style={{ maxWidth: "none" }}>
                <div className="field">
                  <label>Пакет</label>
                  <input className="input" name="packageName" list="pkgs" placeholder="В потоке" required />
                  <datalist id="pkgs">{packages.map((p) => <option key={p.id} value={p.name} />)}</datalist>
                </div>
                <div className="row2">
                  <div className="field"><label>Всего занятий</label><input className="input" name="lessonsTotal" type="number" min={1} defaultValue={8} required /></div>
                  <div className="field"><label>Проведено</label><input className="input" name="lessonsUsed" type="number" min={0} defaultValue={0} /></div>
                </div>
                <div className="field"><label>Примечание</label><input className="input" name="note" placeholder="Оплата за август" /></div>
                <div className="aform__actions"><button className="btn btn--accent btn--sm" style={{ width: "100%", justifyContent: "center" }}>+ Начислить пакет</button></div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ===== ВКЛАДКА: МАТЕРИАЛЫ ===== */}
      {activeTab === "materials" && (
        <div className="awork--split">
          <div className="atable-wrap">
            <table className="atable">
              <thead><tr><th>Тип</th><th>Название</th><th>Размер</th><th>Файл</th><th></th></tr></thead>
              <tbody>
                {student.materials.length === 0 && <tr><td colSpan={5} className="muted">Материалов пока нет</td></tr>}
                {student.materials.map((m) => (
                  <tr key={m.id}>
                    <td><span className="badge">{m.tag}</span></td>
                    <td><b>{m.title}</b></td>
                    <td className="muted">{m.size}</td>
                    <td className="muted">
                      {m.fileUrl ? <a href={m.fileUrl} target="_blank" rel="noreferrer">скачать ↓</a> : "—"}
                    </td>
                    <td className="actions">
                      <ConfirmSubmit action={deleteStudentMaterial.bind(null, id, m.id)} style={{ color: "var(--danger)" }}>×</ConfirmSubmit>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="awork__sticky">
            <div className="acard">
              <h2 style={{ fontSize: 16.5, fontWeight: 700, marginBottom: 14 }}>Добавить материал</h2>
              <form action={addMaterial.bind(null, id)} className="aform" style={{ maxWidth: "none" }}>
                <div className="field"><label>Название</label><input className="input" name="title" placeholder="Слова недели" required /></div>
                <div className="field">
                  <label>Файл (PDF, DOCX, MP3, ZIP — до 30 МБ)</label>
                  <input className="input" type="file" name="file" />
                </div>
                <div className="row2">
                  <div className="field"><label>Тип (авто)</label><input className="input" name="tag" placeholder="PDF" /></div>
                  <div className="field"><label>Размер (авто)</label><input className="input" name="size" placeholder="6 стр." /></div>
                </div>
                <div className="field"><label>Или ссылка</label><input className="input" name="fileUrl" placeholder="https://..." /></div>
                <div className="aform__actions"><button className="btn btn--accent btn--sm" style={{ width: "100%", justifyContent: "center" }}>+ Добавить материал</button></div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ===== ВКЛАДКА: ПРОФИЛЬ И СЕМЬЯ ===== */}
      {activeTab === "profile" && (
        <>
          <div className="acard">
            <h2 style={{ fontSize: 17, fontWeight: 700, marginBottom: 14 }}>Профиль аккаунта</h2>
            <form className="aform" action={updateStudent.bind(null, id)}>
              <div className="row2">
                <div className="field"><label>Имя</label><input className="input" name="name" defaultValue={student.name} /></div>
                <div className="field"><label>Телефон</label><input className="input" name="phone" defaultValue={student.phone ?? ""} /></div>
              </div>
              <div className="row2">
                <div className="field">
                  <label>Активный пакет</label>
                  <input className="input" name="packageName" list="pkgs-prof" defaultValue={student.packageName ?? ""} />
                  <datalist id="pkgs-prof">{packages.map((p) => <option key={p.id} value={p.name} />)}</datalist>
                </div>
                <div className="field"><label>Новый пароль</label><input className="input" name="password" placeholder="оставьте пустым" /></div>
              </div>
              <div className="aform__actions">
                <button className="btn btn--accent btn--sm">Сохранить профиль</button>
                <ConfirmSubmit action={deleteStudent.bind(null, id)} confirmText="Удалить ученика и все его данные?" className="btn btn--danger btn--sm">
                  Удалить ученика
                </ConfirmSubmit>
              </div>
            </form>
          </div>

          <h2 style={{ fontSize: 18, fontWeight: 700, margin: "20px 0 8px" }}>Кто занимается на аккаунте</h2>
          <p className="muted" style={{ marginTop: 0, marginBottom: 12, fontSize: 13.5 }}>
            Аккаунт и оплата общие. Эти записи нужны, чтобы преподаватель видел, с кем именно урок.
          </p>
          <div className="atable-wrap">
            <table className="atable">
              <thead><tr><th>Имя</th><th>Кем приходится</th><th>Заметка</th><th></th></tr></thead>
              <tbody>
                {student.family.length === 0 && <tr><td colSpan={4} className="muted">Записей нет</td></tr>}
                {student.family.map((f) => (
                  <tr key={f.id}>
                    <td><b>{f.name}</b></td>
                    <td className="muted">{f.isSelf ? "владелец аккаунта" : f.relation}</td>
                    <td className="muted">{f.note ?? "—"}</td>
                    <td className="actions">
                      {!f.isSelf && (
                        <ConfirmSubmit action={deleteFamilyMember.bind(null, id, f.id)} style={{ color: "var(--danger)" }}>×</ConfirmSubmit>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="acard">
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Добавить члена семьи</h3>
            <form action={addFamilyMember.bind(null, id)} className="aform" style={{ maxWidth: "none" }}>
              <div className="row2">
                <div className="field"><label>Имя</label><input className="input" name="name" placeholder="Миша" required /></div>
                <div className="field">
                  <label>Кем приходится</label>
                  <select className="input" name="relation" defaultValue="Сын">
                    {["Сын", "Дочь", "Супруг(а)", "Родитель", "Другое"].map((r) => <option key={r}>{r}</option>)}
                  </select>
                </div>
              </div>
              <div className="field"><label>Заметка для педагога</label><input className="input" name="note" placeholder="9 лет, второй год занимается" /></div>
              <div className="aform__actions"><button className="btn btn--ink btn--sm">+ Добавить человека</button></div>
            </form>
          </div>
        </>
      )}
    </>
  );
}
