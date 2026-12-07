require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const path = require("path");

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const studentSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  rollNo: { type: String, required: true, unique: true, trim: true },
  email: { type: String, required: true, trim: true, lowercase: true },
  course: { type: String, required: true, trim: true },
  semester: { type: String, required: true, trim: true },
  phone: { type: String, default: "", trim: true }
}, { timestamps: true });

const Student = mongoose.model("Student", studentSchema);

app.get("/api/health", (_req, res) => {
  res.json({ status: "OK", message: "Student Management System API is running" });
});

app.get("/api/students", async (req, res) => {
  try {
    const q = (req.query.q || "").trim();
    const filter = q ? {
      $or: [
        { name: { $regex: q, $options: "i" } },
        { rollNo: { $regex: q, $options: "i" } },
        { course: { $regex: q, $options: "i" } },
        { email: { $regex: q, $options: "i" } }
      ]
    } : {};
    const students = await Student.find(filter).sort({ createdAt: -1 });
    res.json(students);
  } catch (err) {
    res.status(500).json({ message: "Could not fetch students" });
  }
});

app.post("/api/students", async (req, res) => {
  try {
    const { name, rollNo, email, course, semester, phone } = req.body;
    if (![name, rollNo, email, course, semester].every(v => String(v || "").trim())) {
      return res.status(400).json({ message: "Please fill all required fields" });
    }
    const student = await Student.create({ name, rollNo, email, course, semester, phone });
    res.status(201).json(student);
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: "This roll number already exists" });
    res.status(400).json({ message: err.message || "Could not add student" });
  }
});

app.put("/api/students/:id", async (req, res) => {
  try {
    const { name, rollNo, email, course, semester, phone } = req.body;
    if (![name, rollNo, email, course, semester].every(v => String(v || "").trim())) {
      return res.status(400).json({ message: "Please fill all required fields" });
    }
    const student = await Student.findByIdAndUpdate(
      req.params.id, { name, rollNo, email, course, semester, phone },
      { new: true, runValidators: true }
    );
    if (!student) return res.status(404).json({ message: "Student not found" });
    res.json(student);
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: "This roll number already exists" });
    res.status(400).json({ message: err.message || "Could not update student" });
  }
});

app.delete("/api/students/:id", async (req, res) => {
  try {
    const student = await Student.findByIdAndDelete(req.params.id);
    if (!student) return res.status(404).json({ message: "Student not found" });
    res.json({ message: "Student deleted successfully" });
  } catch (err) {
    res.status(400).json({ message: "Could not delete student" });
  }
});

app.get("*", (_req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));

const PORT = process.env.PORT || 5000;
async function start() {
  if (!process.env.MONGODB_URI) {
    console.error("MONGODB_URI is missing. Add it to your .env file.");
    process.exit(1);
  }
  try {
    await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 15000 });
    console.log("MongoDB connected successfully");
    app.listen(PORT, () => console.log(`Student Management System running on port ${PORT}`));
  } catch (err) {
    console.error("MongoDB connection failed:", err.message);
    process.exit(1);
  }
}
start();
