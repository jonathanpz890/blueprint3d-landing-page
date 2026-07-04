"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const dotenv_1 = __importDefault(require("dotenv"));
const path_1 = __importDefault(require("path"));
const slicer_routes_1 = __importDefault(require("./routes/slicer.routes"));
const management_routes_1 = __importDefault(require("./routes/management.routes"));
const models_routes_1 = __importDefault(require("./routes/models.routes"));
// Load environment variables (Token configured)
dotenv_1.default.config();
const db_service_1 = require("./services/db.service");
// Initialize DB connection
db_service_1.DBService.connectDB();
const app = (0, express_1.default)();
const PORT = process.env.PORT || 5001;
// Security Middlewares
app.use((0, helmet_1.default)({
    crossOriginResourcePolicy: false, // Required if serving images across domains
}));
const allowedOrigins = [
    'https://3d.blueprint-studios.co.il',
    'https://blueprint-studios-3d.netlify.app',
    'http://localhost:5173'
];
app.use((0, cors_1.default)({
    origin: (origin, callback) => {
        // Allow if no origin (curl/postman) or if it's in the allowed list
        if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true);
        }
        else {
            callback(new Error('Blocked by CORS policy'));
        }
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
// Rate limiting to prevent DDoS/Brute-force
const limiter = (0, express_rate_limit_1.default)({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 200, // Limit each IP to 200 requests per `window`
    message: { error: 'Too many requests, please try again later.' },
    standardHeaders: true,
    legacyHeaders: false,
});
app.use(limiter);
app.use(express_1.default.json());
app.use(express_1.default.urlencoded({ extended: true }));
// Serve static files
app.use('/temp', express_1.default.static(path_1.default.join(__dirname, '../temp')));
app.use('/uploads', express_1.default.static(path_1.default.join(__dirname, '../uploads')));
// Routes
app.use('/api', slicer_routes_1.default);
app.use('/api', management_routes_1.default);
app.use('/api/models', models_routes_1.default);
// Health check endpoint
app.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok', time: new Date() });
});
// 404 Route handler
app.use((_req, res) => {
    res.status(404).json({ error: 'Route not found' });
});
// Global Error Handler
app.use((err, _req, res, _next) => {
    console.error('Unhandled Server Error:', err);
    res.status(500).json({
        error: 'Internal Server Error',
        message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong on the server'
    });
});
app.listen(PORT, () => {
    console.log(`🚀 Slicing server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
});
exports.default = app;
