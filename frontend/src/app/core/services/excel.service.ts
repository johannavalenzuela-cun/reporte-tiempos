import { Injectable } from '@angular/core';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import { fechaIso } from '../utils';

@Injectable({ providedIn: 'root' })
export class ExcelService {
  exportar(filas: Record<string, unknown>[], hoja: string, archivo: string) {
    const ws = XLSX.utils.json_to_sheet(filas);
    const columnas = Object.keys(filas[0] ?? {});
    ws['!cols'] = columnas.map(c => ({ wch: Math.max(12, c.length + 4) }));

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, hoja);
    const buffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    saveAs(new Blob([buffer], { type: 'application/octet-stream' }), `${archivo}_${fechaIso(new Date())}.xlsx`);
  }
}
