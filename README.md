# RBD Simulator (Güvenilirlik Blok Diyagramı Simülatörü)

[English](#english) | [Türkçe](#türkçe)

---

## Türkçe

İnteraktif **Güvenilirlik Blok Diyagramı (RBD)** ve ağ güvenilirliği simülasyon aracı. Köprü (bridge) yapıları, kablo bağlantı düğümleri ($R = 1$), tek/çift yönlü akışlar, toplam olasılık / ayrıştırma (decomposition) yöntemi ve rastgele arıza testlerini görsel olarak incelemek için geliştirilmiştir.

### Öne Çıkan Özellikler
* **İnteraktif Diyagram Tasarımı:** Bileşen blokları ve bağlantı düğümleri (`Junction`) ekleyip sürükleyerek özel ağlar kurma ve kablo bağlantılarını yönetme.
* **Tek & Çift Yönlü Bağlantılar:** Yönlü ok veya çift yönlü kablo desteğiyle köprü akışlarını modelleme.
* **Kesin Sistem Güvenilirliği ($R_{\text{sys}}$):** Durum uzayı / yol analizi ile sistem güvenilirliğini, arıza olasılığını ($1 - R_{\text{sys}}$) ve minimal yol sayısını hesaplama.
* **Ayrıştırma (Decomposition) Analizi:** Seçili bir bileşeni $x_i = 1$ ve $x_i = 0$ durumlarına sabitleyerek koşullu güvenilirlikleri ve toplam $R_{\text{sys}}$ değerini görüntüleme.
* **Rastgele Arıza Testi:** Bileşenlerin $R_i$ değerlerine göre rastgele çalışma/arıza durumlarını simüle etme ve aktif geçiş yollarını izleme.

### Canlı Demo
GitHub Pages yayınlandıktan sonra: `https://buseyurtcontact-code.github.io/rbd-simulator/`

### Teknolojiler
* HTML5, CSS3, Vanilla JavaScript (SVG ağ çizimi)

---

## English

An interactive **Reliability Block Diagram (RBD)** and network reliability simulator designed to explore bridge structures, wire junction nodes ($R = 1$), directed/undirected connections, decomposition (pivoting) analysis, and random failure testing.

### Key Features
* **Interactive Diagram Builder:** Add and drag component blocks and junction nodes, connect/remove wires, and customize component reliabilities ($R_i$).
* **Directed & Undirected Edges:** Model unidirectional or bidirectional bridge paths.
* **Exact System Reliability ($R_{\text{sys}}$):** Compute exact system reliability, unreliability ($1 - R_{\text{sys}}$), and minimal path count.
* **Decomposition (Pivoting) Support:** Fix a selected block to $x_i = 1$ and $x_i = 0$ to inspect conditional branch reliabilities and overall system reliability.
* **Random Failure Simulation:** Run randomized component failure trials based on each block's $R_i$ and inspect active paths from `START` to `END`.

### Live Demo
Once GitHub Pages is enabled: `https://buseyurtcontact-code.github.io/rbd-simulator/`

### Built With
* HTML5, CSS3, Vanilla JavaScript (SVG wire rendering)
