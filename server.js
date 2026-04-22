const express = require('express');
const session = require('express-session');
const fs = require('fs');
const path = require('path'); // Dùng để xử lý đường dẫn file chính xác
const app = express();
const PORT = 3000;

// 1. Middleware
app.use(express.json());
app.use(session({
    secret: 'web_secret_key',
    resave: false,
    saveUninitialized: true,
    cookie: { maxAge: 600000 } // Session tồn tại 10 phút
}));

// 2. Dữ liệu mẫu (Bài 1 & 5)
let students = [
    { id: 1, name: "Nguyen Van A", email: "a@gmail.com" },
    { id: 2, name: "Tran Thi B", email: "b@gmail.com" },
    { id: 3, name: "Le Van C", email: "c@gmail.com" },
    { id: 4, name: "Pham Thi D", email: "d@gmail.com" }
];

// --- BÀI 1 & 5: QUẢN LÝ SINH VIÊN ---

// Lấy danh sách + Tìm kiếm + Phân trang
app.get('/students', (req, res) => {
    let result = [...students];
    const { name, page, limit } = req.query;

    // Tìm kiếm: GET /students/search?name=... (hoặc dùng query trực tiếp)
    if (name) {
        result = result.filter(s => s.name.toLowerCase().includes(name.toLowerCase()));
    }

    // Phân trang: GET /students?page=1&limit=2
    if (page && limit) {
        const p = parseInt(page) || 1;
        const l = parseInt(limit) || 2;
        const start = (p - 1) * l;
        result = result.slice(start, start + l);
    }
    res.json(result);
});

// Chi tiết sinh viên
app.get('/students/:id', (req, res) => {
    const student = students.find(s => s.id === parseInt(req.params.id));
    if (!student) return res.status(404).json({ message: "Không tìm thấy sinh viên" });
    res.json(student);
});

// Thêm sinh viên (Có Validate)
app.post('/students', (req, res) => {
    const { name, email } = req.body;
    if (!name || name.length < 2) return res.status(400).json({ message: "Tên không được rỗng và >= 2 ký tự" });
    if (!email || !email.includes('@')) return res.status(400).json({ message: "Email không đúng định dạng" });
    if (students.find(s => s.email === email)) return res.status(400).json({ message: "Email đã tồn tại" });

    const newStudent = { id: Date.now(), name, email };
    students.push(newStudent);
    res.status(201).json(newStudent);
});

// --- BÀI 2: BLOCKING VS NON-BLOCKING ---

app.get('/sync', (req, res) => {
    try {
        const filePath = path.join(__dirname, 'test.txt');
        console.log("Đang đọc đồng bộ...");
        const data = fs.readFileSync(filePath, 'utf8');
        res.send(`Dữ liệu đồng bộ: ${data}`);
    } catch (err) {
        res.status(500).send("Lỗi đọc file đồng bộ");
    }
});

app.get('/async', (req, res) => {
    const filePath = path.join(__dirname, 'test.txt');
    console.log("Bắt đầu đọc bất đồng bộ...");
    fs.readFile(filePath, 'utf8', (err, data) => {
        if (err) return res.status(500).send("Lỗi đọc file bất đồng bộ: " + err.message);
        console.log("Đã đọc xong file!");
        res.send(`Dữ liệu bất đồng bộ: ${data}`);
    });
    console.log("Lệnh này chạy trước khi file được đọc xong (Non-blocking)");
});

// --- BÀI 3: SESSION (ĐĂNG NHẬP) ---

app.post('/login', (req, res) => {
    const { username, password } = req.body;
    if (username === 'admin' && password === '123456') {
        req.session.user = username;
        return res.json({ message: "Đăng nhập thành công" });
    }
    res.status(400).json({ message: "Sai tài khoản hoặc mật khẩu" });
});

app.get('/profile', (req, res) => {
    if (req.session.user) {
        res.json({ message: `Chào mừng ${req.session.user}`, session: req.session });
    } else {
        res.status(401).json({ message: "Vui lòng đăng nhập trước" });
    }
});

app.get('/logout', (req, res) => {
    req.session.destroy();
    res.json({ message: "Đã đăng xuất" });
});

// Trang chủ mặc định
app.get('/', (req, res) => {
    res.send("<h1>Server đang chạy!</h1><p>Dùng Postman để test các API.</p>");
});

app.listen(PORT, () => {
    console.log(`Server chạy tại: http://localhost:${PORT}`);
});