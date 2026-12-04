export const rupiah = (n) => 'Rp ' + Number(n).toLocaleString('id-ID');
export const angka = (n) => (Number(n) === 0 ? '-' : Number(n).toLocaleString('id-ID'));
export const tanggal = (d) =>
    new Date(d).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
