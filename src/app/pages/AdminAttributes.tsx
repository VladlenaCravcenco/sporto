import { ATTRIBUTE_SCOPE_PREFIX, parseAttributeScopes, type AttributeScopes } from '../../lib/attribute-scope';
import { useEffect, useState } from 'react';
import { Plus, Save, Trash2, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useCategories } from '../contexts/CategoriesContext';
import { useAdminLang } from '../contexts/AdminLangContext';
import type { ProductAttributeDefinition, ProductAttributeType } from '../hooks/useProductAttributes';

const EMPTY: Omit<ProductAttributeDefinition, 'id'> = {
  code: '',
  name_ro: '',
  name_ru: '',
  value_type: 'number',
  unit: '',
  unit_ro: '',
  unit_ru: '',
  options: [],
  category_ids: [],
  filter_enabled: true,
  specification_enabled: true,
  sort_order: 0,
  active: true,
};

export function AdminAttributes() {
  const { lang } = useAdminLang();
  const l = (ro: string, ru: string) => lang === 'ru' ? ru : ro;
  const categories = useCategories();
  const [rows, setRows] = useState<ProductAttributeDefinition[]>([]);
  const [form, setForm] = useState<Omit<ProductAttributeDefinition, 'id'>>(EMPTY);
  const [editId, setEditId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [scopes, setScopes] = useState<AttributeScopes>({});
  const [selectedSubs, setSelectedSubs] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const [definitions, scopeRows] = await Promise.all([
      supabase.from('product_attributes').select('*').order('sort_order').order('name_ro'),
      supabase.from('site_settings').select('key,value').like('key', ATTRIBUTE_SCOPE_PREFIX + '%'),
    ]);
    if (definitions.error || scopeRows.error) { setMessage(l('Nu se pot încărca filtrele.', 'Не удалось загрузить фильтры.')); return; }
    setRows((definitions.data as ProductAttributeDefinition[] | null) ?? []);
    setScopes(parseAttributeScopes(scopeRows.data || []));
  };

  useEffect(() => { load(); }, []);

  const edit = (row: ProductAttributeDefinition) => {
    const { id, ...next } = row;
    setEditId(id);
    setForm(next);
    setSelectedSubs(scopes[row.id] ?? categories.filter(c => !row.category_ids.length || row.category_ids.includes(c.id)).flatMap(c => c.subcategories.map(sub => `${c.id}/${sub.id}`)));
    setMessage('');
    setOpen(true);
  };

  const save = async () => {
    if (saving) return;
    setSaving(true);
    const payload = {
      ...form,
      category_ids: [...new Set(selectedSubs.map(key => key.split('/')[0]))],
      code: editId ? form.code : `attribute_${crypto.randomUUID().replaceAll('-', '')}`,
      unit: form.unit_ru?.trim() || form.unit_ro?.trim() || null,
      unit_ro: form.unit_ro?.trim() || null,
      unit_ru: form.unit_ru?.trim() || null,
      options: form.value_type === 'select'
        ? (form.options ?? []).map((option) => option.trim()).filter(Boolean)
        : [],
    };
    const result = editId
      ? await supabase.from('product_attributes').update(payload).eq('id', editId).select('id').single()
      : await supabase.from('product_attributes').insert(payload).select('id').single();
    let error = result.error;
    if (!error && result.data) {
      setEditId(result.data.id);
      setForm(current => ({ ...current, code: payload.code }));
      const savedScope = await supabase.from('site_settings').upsert({ key: ATTRIBUTE_SCOPE_PREFIX + result.data.id, value: JSON.stringify(selectedSubs) }, { onConflict: 'key' });
      error = savedScope.error;
    }
    setSaving(false);
    setMessage(error ? error.message : l('Caracteristica a fost salvată', 'Характеристика сохранена'));
    if (!error) {
      setOpen(false);
      setEditId(null);
      setForm(EMPTY);
      load();
    }
  };

  const remove = async (id: string) => {
    if (!confirm(l('Ștergeți caracteristica?', 'Удалить характеристику?'))) return;
    await supabase.from('product_attributes').delete().eq('id', id);
    load();
  };

  const toggleSubcategory = (key: string) => {
    setSelectedSubs(current => current.includes(key) ? current.filter(id => id !== key) : [...current, key]);
  };

  return (
    <div className="admin-section">
      <div className="admin-section-heading">
        <div>
          <h1 className="text-xl admin-ink">{l('Caracteristici și filtre', 'Характеристики и фильтры')}</h1>
          <p className="text-xs admin-muted mt-1">
            {l('Configurați câmpurile disponibile pentru fiecare subcategorie.', 'Настройте поля, доступные для каждой подкатегории.')}
          </p>
        </div>
        <button
          onClick={() => { setEditId(null); setForm(EMPTY); setSelectedSubs([]); setOpen(true); }}
          className="flex items-center gap-2 admin-solid admin-on-solid px-4 py-2 !text-xs  "
        >
          <Plus className="w-3.5 h-3.5" />
          {l('Caracteristică nouă', 'Новая характеристика')}
        </button>
      </div>

      {message && <div className="mb-4 border admin-border admin-surface px-4 py-3 text-xs">{message}</div>}

      <div className="admin-card">
        {rows.length === 0 ? (
          <div className="p-10 text-center text-sm admin-muted">
            {l('Nu există caracteristici. Rulați migrarea SQL și creați prima caracteristică.', 'Характеристик пока нет. Запустите SQL-миграцию и создайте первую.')}
          </div>
        ) : rows.map((row) => (
          <div key={row.id} className="flex items-center gap-4 px-4 py-3 border-b admin-border last:border-0">
            <button onClick={() => edit(row)} className="flex-1 text-left min-w-0">
              <div className="text-sm admin-ink">{lang === 'ru' ? row.name_ru : row.name_ro}</div>
              <div className="text-xs admin-muted mt-0.5">
                {row.value_type}{(lang === 'ru' ? row.unit_ru : row.unit_ro) || row.unit ? ` · ${(lang === 'ru' ? row.unit_ru : row.unit_ro) || row.unit}` : ''} · {(scopes[row.id] ?? categories.filter(c => !row.category_ids.length || row.category_ids.includes(c.id)).flatMap(c => c.subcategories.map(sub => sub.id))).length} {l('subcat.', 'подкат.')}
              </div>
            </button>
            <span className={`text-xs px-2 py-1 ${row.filter_enabled ? 'admin-solid admin-on-solid' : 'admin-muted-surface admin-muted'}`}>
              {l('Filtru', 'Фильтр')}
            </span>
            <button onClick={() => remove(row.id)} className="admin-muted hover:text-red-500">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      {open && (
        <div className="fixed inset-0 z-[200] bg-black/50 flex justify-end">
          <div className="w-full max-w-xl admin-surface h-full overflow-y-auto p-5 sm:p-7">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg">{editId ? l('Editare', 'Редактирование') : l('Caracteristică nouă', 'Новая характеристика')}</h2>
              <button onClick={() => setOpen(false)}><X className="w-5 h-5" /></button>
            </div>

            {message && <p role="status" className="text-sm mb-4">{message}</p>}
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field label="Nume RO" placeholder="De ex.: Greutatea maximă a utilizatorului" value={form.name_ro} onChange={(name_ro) => setForm({ ...form, name_ro })} />
                <Field label="Название RU" placeholder="Например: Максимальный вес пользователя" value={form.name_ru} onChange={(name_ru) => setForm({ ...form, name_ru })} />
              </div>
              <div className={form.value_type === 'number' ? 'space-y-3' : 'grid grid-cols-1 sm:grid-cols-2 gap-3'}>
                <label className="text-xs admin-muted">
                  {l('Tip valoare', 'Тип значения')}
                  <select
                    value={form.value_type}
                    onChange={(event) => {
                      const value_type = event.target.value as ProductAttributeType;
                      setForm({
                        ...form,
                        value_type,
                        unit: value_type === 'number' ? form.unit : '',
                        unit_ro: value_type === 'number' ? form.unit_ro : '',
                        unit_ru: value_type === 'number' ? form.unit_ru : '',
                        options: value_type === 'select' ? form.options : [],
                      });
                    }}
                    className="mt-1 w-full h-10 border admin-border px-3 text-sm admin-surface"
                  >
                    <option value="number">{l('Număr / valori exacte', 'Число / точные значения')}</option>
                    <option value="select">{l('Listă de valori', 'Список значений')}</option>
                    <option value="boolean">{l('Da / Nu', 'Да / Нет')}</option>
                    <option value="text">{l('Text fără filtru', 'Текст без фильтра')}</option>
                  </select>
                </label>
                {form.value_type === 'number' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Field label="Unitate RO" placeholder="De ex.: kg, cm, W" value={form.unit_ro ?? form.unit ?? ''} onChange={(unit_ro) => setForm({ ...form, unit_ro })} />
                    <Field label="Единица RU" placeholder="Например: кг, см, Вт" value={form.unit_ru ?? form.unit ?? ''} onChange={(unit_ru) => setForm({ ...form, unit_ru })} />
                  </div>
                ) : form.value_type === 'select' ? (
                  <Field
                    label={l('Valori separate prin virgulă', 'Варианты через запятую')}
                    placeholder={l('De ex.: Oțel, Cauciuc, Plastic', 'Например: Сталь, Резина, Пластик')}
                    value={(form.options ?? []).join(',')}
                    onChange={(value) => setForm({
                      ...form,
                      options: value.split(','),
                    })}
                  />
                ) : (
                  <label className="text-xs admin-muted">
                    {l('Valoare', 'Значение')}
                    <input
                      readOnly
                      placeholder={
                        form.value_type === 'boolean'
                          ? l('Da sau Nu', 'Да или Нет')
                          : l('De ex.: Motor cu curent alternativ', 'Например: Двигатель переменного тока')
                      }
                      className="mt-1 w-full h-10 border admin-border admin-canvas px-3 text-sm admin-muted"
                    />
                  </label>
                )}
              </div>

              <div>
                <p className="text-xs admin-muted mb-2">{l('Subcategorii', 'Подкатегории')}</p>
                <p className="text-xs admin-muted mb-3">{l('Selectați subcategoriile în care apare filtrul. Fără selecție, filtrul este ascuns.', 'Выберите подкатегории для фильтра. Без выбора фильтр скрыт.')}</p>
                {message && <p role="status" className="text-sm mb-4">{message}</p>}
            <div className="space-y-4">
                  {categories.map(category => <fieldset key={category.id}>
                    <legend className="text-sm mb-2">{category.name[lang]}</legend>
                    <div className="grid grid-cols-2 gap-2">
                      {category.subcategories.map(sub => {
                        const key = `${category.id}/${sub.id}`;
                        return <label key={key} className="flex items-center gap-2 border admin-border px-3 py-2 text-xs">
                          <input type="checkbox" checked={selectedSubs.includes(key)} onChange={() => toggleSubcategory(key)} />
                          {sub.name[lang]}
                        </label>;
                      })}
                    </div>
                  </fieldset>)}
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={form.specification_enabled} onChange={(event) => setForm({ ...form, specification_enabled: event.target.checked })} />
                {l('Afișează în caracteristicile produsului', 'Показывать в характеристиках товара')}
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={form.filter_enabled} disabled={form.value_type === 'text'} onChange={(event) => setForm({ ...form, filter_enabled: event.target.checked })} />
                {l('Afișează ca filtru în catalog', 'Показывать как фильтр в каталоге')}
              </label>
              <button onClick={save} disabled={saving} className="w-full flex items-center justify-center gap-2 admin-solid admin-on-solid py-3 !text-xs  ">
                <Save className="w-4 h-4" />
                {l('Salvează', 'Сохранить')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Field({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string }) {
  return (
    <label className="text-xs admin-muted">
      {label}
      <input
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 w-full h-10 border admin-border px-3 text-sm"
      />
    </label>
  );
}
