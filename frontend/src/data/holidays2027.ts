export interface Holiday2027 {
  date: string
  label: string
  kind: 'Libur Nasional' | 'Cuti Bersama'
}

// Daftar Hari Libur Nasional & Cuti Bersama Indonesia Tahun 2027 (SKB 3 Menteri)
export const HOLIDAYS_2027: Holiday2027[] = [
  // Hari Libur Nasional 2027
  { date: '2027-01-01', label: 'Tahun Baru 2027 Masehi', kind: 'Libur Nasional' },
  { date: '2027-01-05', label: 'Isra Mikraj Nabi Muhammad SAW 1448 H', kind: 'Libur Nasional' },
  { date: '2027-02-06', label: 'Tahun Baru Imlek 2578 Kongzili', kind: 'Libur Nasional' },
  { date: '2027-03-08', label: 'Hari Suci Nyepi (Tahun Baru Saka 1949)', kind: 'Libur Nasional' },
  { date: '2027-03-10', label: 'Hari Raya Idulfitri 1448 H (Hari 1)', kind: 'Libur Nasional' },
  { date: '2027-03-11', label: 'Hari Raya Idulfitri 1448 H (Hari 2)', kind: 'Libur Nasional' },
  { date: '2027-03-26', label: 'Wafat Yesus Kristus', kind: 'Libur Nasional' },
  { date: '2027-03-28', label: 'Kebangkitan Yesus Kristus (Paskah)', kind: 'Libur Nasional' },
  { date: '2027-05-01', label: 'Hari Buruh Internasional', kind: 'Libur Nasional' },
  { date: '2027-05-06', label: 'Kenaikan Yesus Kristus', kind: 'Libur Nasional' },
  { date: '2027-05-17', label: 'Hari Raya Iduladha 1448 H', kind: 'Libur Nasional' },
  { date: '2027-05-20', label: 'Hari Raya Waisak 2571 BE', kind: 'Libur Nasional' },
  { date: '2027-06-01', label: 'Hari Lahir Pancasila', kind: 'Libur Nasional' },
  { date: '2027-06-06', label: '1 Muharam Tahun Baru Islam 1449 H', kind: 'Libur Nasional' },
  { date: '2027-08-15', label: 'Maulid Nabi Muhammad SAW', kind: 'Libur Nasional' },
  { date: '2027-08-17', label: 'Hari Kemerdekaan Republik Indonesia', kind: 'Libur Nasional' },
  { date: '2027-12-25', label: 'Hari Raya Natal', kind: 'Libur Nasional' },
  { date: '2027-12-26', label: 'Isra Mikraj Nabi Muhammad SAW 1449 H', kind: 'Libur Nasional' },

  // Cuti Bersama 2027
  { date: '2027-02-05', label: 'Cuti Bersama Imlek 2578', kind: 'Cuti Bersama' },
  { date: '2027-03-09', label: 'Cuti Bersama Idulfitri 1448 H', kind: 'Cuti Bersama' },
  { date: '2027-03-12', label: 'Cuti Bersama Idulfitri 1448 H', kind: 'Cuti Bersama' },
  { date: '2027-03-15', label: 'Cuti Bersama Idulfitri 1448 H', kind: 'Cuti Bersama' },
  { date: '2027-03-25', label: 'Cuti Bersama Wafat Yesus Kristus', kind: 'Cuti Bersama' },
  { date: '2027-05-18', label: 'Cuti Bersama Iduladha 1448 H', kind: 'Cuti Bersama' },
  { date: '2027-05-19', label: 'Cuti Bersama Waisak 2571 BE', kind: 'Cuti Bersama' },
  { date: '2027-12-24', label: 'Cuti Bersama Natal', kind: 'Cuti Bersama' },
]
