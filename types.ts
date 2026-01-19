
export type StatusKehadiran = 'Dalam Proses' | 'Diluluskan' | 'Ditolak';

export interface RekodKeberadaan {
  id: string;
  nama: string;
  sebab: string;
  lokasi: string;
  anggaranJarak: string;
  anggaranMasa?: string;
  tarikh: string;
  masaKeluar: string;
  masaMasuk: string;
  status: StatusKehadiran;
  ulasanKJ?: string;
  timestamp: string;
}

export enum ViewMode {
  Lecturer = 'Lecturer',
  KJ = 'KJ',
  Admin = 'Admin'
}
