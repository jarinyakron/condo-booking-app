const socket = io();
const tableBody = document.getElementById("room-table-body");

// ฟังก์ชันสำหรับแสดงข้อมูลในตาราง
function renderBookings(bookings) {
  // ลบข้อมูลเก่าในตารางออกก่อน
  tableBody.innerHTML = "";

  // วนลูปเพื่อสร้างแถว (row) สำหรับข้อมูลแต่ละรายการ
  bookings.forEach(booking => {
    const row = document.createElement("tr");
    row.classList.add("hover:bg-gray-100", "border-b", "border-gray-200");

    row.innerHTML = `
      <td class="py-3 px-6 whitespace-nowrap">${booking.room}</td>
      <td class="py-3 px-6 whitespace-nowrap">
        <span class="py-1 px-3 rounded-full text-xs font-semibold ${
          booking.status === "จองแล้ว" ? "bg-red-200 text-red-600" : "bg-green-200 text-green-600"
        }">
          ${booking.status}
        </span>
      </td>
      <td class="py-3 px-6 whitespace-nowrap">
        <button class="bg-red-500 text-white py-1 px-3 rounded text-xs hover:bg-red-600 delete-btn" data-id="${booking.id}">
          ลบ
        </button>
      </td>
    `;
    tableBody.appendChild(row);
  });
}

// เมื่อ client เชื่อมต่อกับ Socket.IO
socket.on("connect", () => {
  console.log("🔗 Connected to server");
});

// ดึงข้อมูลครั้งแรกเมื่อหน้าเว็บโหลด
fetch("/api/bookings")
  .then(res => res.json())
  .then(bookings => {
    console.log("✅ Fetched bookings:", bookings);
    renderBookings(bookings);
  })
  .catch(error => console.error("Error fetching bookings:", error));

// ฟังเหตุการณ์ 'updateBookings' จากเซิร์ฟเวอร์เพื่ออัปเดตข้อมูลแบบเรียลไทม์
socket.on("updateBookings", (bookings) => {
  console.log("🔄 Received real-time update:", bookings);
  renderBookings(bookings);
});
