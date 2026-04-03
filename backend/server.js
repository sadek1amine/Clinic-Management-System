const express = require("express");
const { Pool } = require("pg");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

// =========================
// 🔗 PostgreSQL Connection
// =========================
const pool = new Pool({
  user: "postgres",
  host: "localhost",
  database: "clinic",
  password: "sadek2025",
  port: 5432,
});

pool.connect()
  .then(() => console.log("✅ Connected to PostgreSQL"))
  .catch(err => console.error("❌ Connection error:", err));


// =========================
// 🏠 DASHBOARD API
// =========================
app.get("/dashboard", async (req, res) => {
  try {
    const patients = await pool.query("SELECT COUNT(*) FROM patients");
    const doctors = await pool.query("SELECT COUNT(*) FROM doctors");

    const todayAppointments = await pool.query(`
      SELECT COUNT(*) FROM appointments
      WHERE date = CURRENT_DATE
    `);

    const invoices = await pool.query("SELECT COUNT(*) FROM invoices");

    const roomsUsed = await pool.query(`
      SELECT COUNT(*) FROM admissions
      WHERE exit_date IS NULL
    `);

    const totalRooms = await pool.query("SELECT COUNT(*) FROM rooms");

    const used = parseInt(roomsUsed.rows[0].count);
    const total = parseInt(totalRooms.rows[0].count);

    res.json({
      patients: parseInt(patients.rows[0].count),
      doctors: parseInt(doctors.rows[0].count),
      todayAppointments: parseInt(todayAppointments.rows[0].count),
      invoices: parseInt(invoices.rows[0].count),
      roomsUsed: used,
      roomsFree: total - used
    });

  } catch (err) {
    console.error(err);
    res.status(500).send("Server Error");
  }
});


// =========================
// 👥 PATIENTS API
// =========================
app.get("/patients", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM patients ORDER BY id DESC");
    res.json(result.rows);
  } catch (err) {
    res.status(500).send("Error fetching patients");
  }
});

app.post("/patients", async (req, res) => {
  try {
    const { name, age, gender, phone } = req.body;

    await pool.query(
      "INSERT INTO patients(name, age, gender, phone) VALUES($1,$2,$3,$4)",
      [name, age, gender, phone]
    );

    res.send("Added");
  } catch (err) {
    res.status(500).send("Error adding patient");
  }
});

app.delete("/patients/:id", async (req, res) => {
  try {
    const id = req.params.id;
    await pool.query("DELETE FROM patients WHERE id = $1", [id]);
    res.send("Deleted");
  } catch (err) {
    res.status(500).send("Error deleting patient");
  }
});


// =========================
// 👨‍⚕️ DOCTORS API
// =========================
app.get("/doctors", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM doctors ORDER BY id DESC");
    res.json(result.rows);
  } catch (err) {
    res.status(500).send("Error fetching doctors");
  }
});


// =========================
// 📅 APPOINTMENTS API
// =========================
app.get("/appointments", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        a.id,
        p.name AS patient_name,
        d.name AS doctor_name,
        a.date,
        a.time,
        a.status
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      JOIN doctors d ON a.doctor_id = d.id
      ORDER BY a.id DESC
    `);

    res.json(result.rows);
  } catch (err) {
    res.status(500).send("Error fetching appointments");
  }
});

app.post("/appointments", async (req, res) => {
  try {
    const { patient_id, doctor_id, date, time, status } = req.body;

    await pool.query(
      `INSERT INTO appointments(patient_id, doctor_id, date, time, status)
       VALUES($1,$2,$3,$4,$5)`,
      [patient_id, doctor_id, date, time, status]
    );

    res.send("Appointment added");
  } catch (err) {
    res.status(500).send("Error adding appointment");
  }
});


// =========================
// 💰 INVOICES API
// =========================
app.get("/invoices", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT i.id, i.total, i.date, p.name
      FROM invoices i
      JOIN patients p ON i.patient_id = p.id
      ORDER BY i.id DESC
    `);

    res.json(result.rows);
  } catch (err) {
    res.status(500).send("Error fetching invoices");
  }
});

app.post("/invoices", async (req, res) => {
  try {
    const { patient_id, total } = req.body;

    await pool.query(
      "INSERT INTO invoices(patient_id, total) VALUES($1,$2)",
      [patient_id, total]
    );

    res.send("Invoice added");
  } catch (err) {
    res.status(500).send("Error adding invoice");
  }
});


// =========================
// 🧪 LAB TESTS
// =========================
app.get("/lab-tests", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM lab_tests ORDER BY id DESC");
    res.json(result.rows);
  } catch (err) {
    res.status(500).send("Error fetching lab tests");
  }
});

app.get("/test-results", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        tr.id,
        p.name AS patient_name,
        lt.name AS test_name,
        tr.result,
        tr.date
      FROM test_results tr
      JOIN patients p ON tr.patient_id = p.id
      JOIN lab_tests lt ON tr.test_id = lt.id
      ORDER BY tr.id DESC
    `);

    res.json(result.rows);
  } catch (err) {
    res.status(500).send("Error fetching results");
  }
});

app.post("/test-results", async (req, res) => {
  try {
    const { patient_id, test_id, result } = req.body;

    await pool.query(
      "INSERT INTO test_results(patient_id, test_id, result) VALUES($1,$2,$3)",
      [patient_id, test_id, result]
    );

    res.send("Result added");
  } catch (err) {
    res.status(500).send("Error adding result");
  }
});


// =========================
// 🏥 ROOMS & ADMISSIONS
// =========================
app.get("/rooms", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM rooms ORDER BY number ASC");
    res.json(result.rows);
  } catch (err) {
    res.status(500).send("Error fetching rooms");
  }
});
await pool.query(
  "INSERT INTO admissions(patient_id, room_id, entry_date) VALUES($1,$2,$3)",
  [patient_id, room_id, entry_date]
);

// 🔴 update room status
await pool.query(
  "UPDATE rooms SET status = 'used' WHERE id = $1",
  [room_id]
);

app.put("/admissions/:id/exit", async (req, res) => {
  const id = req.params.id;

  const admission = await pool.query(
    "SELECT room_id FROM admissions WHERE id = $1",
    [id]
  );

  const room_id = admission.rows[0].room_id;

  await pool.query(
    "UPDATE admissions SET exit_date = CURRENT_DATE WHERE id = $1",
    [id]
  );

  await pool.query(
    "UPDATE rooms SET status = 'free' WHERE id = $1",
    [room_id]
  );

  res.send("Patient discharged");
});

app.get("/admissions", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        a.id,
        p.name AS patient_name,
        r.number AS room_number,
        a.entry_date,
        a.exit_date
      FROM admissions a
      JOIN patients p ON a.patient_id = p.id
      JOIN rooms r ON a.room_id = r.id
      ORDER BY a.id DESC
    `);

    res.json(result.rows);
  } catch (err) {
    res.status(500).send("Error fetching admissions");
  }
});

app.post("/admissions", async (req, res) => {
  try {
    const { patient_id, room_id, entry_date } = req.body;

    await pool.query(
      "INSERT INTO admissions(patient_id, room_id, entry_date) VALUES($1,$2,$3)",
      [patient_id, room_id, entry_date]
    );

    res.send("Admitted");
  } catch (err) {
    res.status(500).send("Error adding admission");
  }
});


// =========================
// ▶ SERVER START (ONLY ONCE)
// =========================
app.listen(3000, () => {
  console.log("Server running on http://localhost:3000");
});