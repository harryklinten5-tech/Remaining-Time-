import * as XLSX from 'xlsx';

const aliases = {
  date: ['date', 'work date', 'timesheet date', 'entry date'],
  project: ['project', 'project name'],
  task: ['task', 'task name', 'activity', 'work item'],
  hours: ['hours', 'logged hours', 'time spent', 'duration', 'total hours', 'worked hours'],
  employee: ['employee', 'employee name', 'employee id', 'user']
};

const normalizeHeader = value => String(value ?? '').trim().toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ');

function mapRow(row) {
  const normalized = Object.fromEntries(Object.entries(row).map(([key, value]) => [normalizeHeader(key), value]));
  const get = field => {
    const key = aliases[field].find(alias => normalized[alias] !== undefined && normalized[alias] !== '');
    return key ? normalized[key] : '';
  };
  const date = get('date');
  const project = get('project');
  const task = get('task');
  const hours = get('hours');
  const employee = get('employee');
  return {
    date: date instanceof Date ? date.toISOString().slice(0, 10) : String(date ?? '').trim(),
    project: String(project ?? '').trim(),
    task: String(task ?? '').trim(),
    hours: String(hours ?? '').trim(),
    employee: String(employee ?? '').trim()
  };
}

function validateRows(rows) {
  const mapped = rows.map(mapRow).filter(row => row.date || row.project || row.task || row.hours);
  if (!mapped.length) throw new Error('No timesheet rows were found in this file.');
  const invalid = mapped.find(row => !row.date || !row.hours);
  if (invalid) throw new Error('Each timesheet row must include at least a date and logged hours. Check the exported column headings.');
  return mapped;
}

export async function parseKekaTimesheet(file) {
  const extension = file.name.split('.').pop()?.toLowerCase();
  if (!['csv', 'xlsx', 'xls', 'json'].includes(extension)) {
    throw new Error('Please select a CSV, Excel (.xlsx/.xls), or JSON timesheet export.');
  }

  if (extension === 'json') {
    const content = JSON.parse(await file.text());
    const rows = Array.isArray(content) ? content : content.data;
    if (!Array.isArray(rows)) throw new Error('JSON export must contain an array of timesheet rows.');
    return validateRows(rows);
  }

  const bytes = await file.arrayBuffer();
  const workbook = XLSX.read(bytes, { type: 'array', cellDates: true });
  const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
  if (!firstSheet) throw new Error('The selected workbook does not contain a worksheet.');
  const rows = XLSX.utils.sheet_to_json(firstSheet, { defval: '', raw: false });
  return validateRows(rows);
}
