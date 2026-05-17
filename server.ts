import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { createServer } from 'http';
import { Server } from 'socket.io';
import nodemailer from 'nodemailer';
import mongoose from 'mongoose';

async function startServer() {
  const app = express();
  const PORT = 3000;
  
  // Connect to MongoDB Atlas in Production
  // const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/ramanujganj';
  // mongoose.connect(MONGO_URI).then(() => console.log('Database connected.')).catch(console.error);

  // Create HTTP server for Socket.io
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });

  app.use(express.json());

  // Socket.io connection
  io.on('connection', (socket) => {
    console.log(`[Admin Dashboard] New socket connection: ${socket.id}`);
  });

  // Basic mock integrations for Admin Notifications
  const ADMIN_EMAIL = 'ss0836384@gmail.com';
  const ADMIN_PHONE = '+91 9098495546';

  const sendEmailAlert = async (subject: string, body: string) => {
    console.log(`\n=== 📧 EMAIL ALERT TO ${ADMIN_EMAIL} ===\nSubject: ${subject}\n${body}\n=========================================\n`);
    // Placeholder nodemailer config
    // In production, configure with SMTP relay credentials
  };

  const sendSmsAlert = async (body: string) => {
    console.log(`\n=== 📱 SMS ALERT TO ${ADMIN_PHONE} ===\n${body}\n=========================================\n`);
    // Placeholder Twilio config
    // In production, initialize Twilio client with actual keys
  };

  // Endpoint to handle login events and dispatch alerts
  app.post('/api/auth/login-event', (req, res) => {
    const { phone, name, action } = req.body;
    
    // Grab mock headers for IP and Browser info
    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'Unknown IP';
    const userAgent = req.headers['user-agent'] || 'Unknown Browser';
    
    const time = new Date().toLocaleString();

    const title = `New User ${action || 'Login'} Alert`;
    const message = `User ${name || 'Unknown'} (${phone}) logged in.`;
    
    // Details for Admin
    const details = {
      phone,
      ip,
      device: userAgent.substring(0, 50) + '...',
      location: 'Ramanujganj, Chhattisgarh (Simulated)',
    };

    // 1. Send Real-Time Socket Alert
    io.emit('adminAlert', {
      type: 'LOGIN_SECURITY',
      message: message,
      meta: details,
    });

    // 2. Send Email
    const emailBody = `A user has just accessed the platform.\nTime: ${time}\nPhone: ${phone}\nIP: ${ip}\nDevice: ${details.device}`;
    sendEmailAlert(`${title} - Ramanujganj Mart`, emailBody);

    // 3. Send SMS
    sendSmsAlert(`RMN MART ALERT: ${title}. Phone: ${phone}. See admin dashboard for details.`);

    res.json({ success: true, message: 'Alerts dispatched successfully' });
  });


  // === FULL-STACK E-COMMERCE ENDPOINTS ===

  // Products API
  app.get('/api/products', (req, res) => {
    // In real app: const products = await Product.find();
    res.json({ success: true, message: 'Products fetched successfully' });
  });

  app.get('/api/products/:id', (req, res) => {
    // In real app: const product = await Product.findById(req.params.id);
    res.json({ success: true, message: 'Product details fetched successfully' });
  });

  // Orders API
  app.post('/api/orders/create', (req, res) => {
    // In real app: Verify payment gateway and create order.
    // Emit real-time auth to admin dashboard
    io.emit('adminAlert', {
      type: 'ORDER_SECURE',
      message: 'A new order has been placed successfully!',
      meta: { amount: req.body.totalAmount }
    });
    res.json({ success: true, orderId: "ORD" + Date.now() });
  });

  // User Verification
  app.post('/api/users/verify-otp', (req, res) => {
    // Add logic here
    res.json({ success: true, token: 'jwt_mock_token' });
  });

  // === MOCK API ENDPOINTS FOR ECOSYSTEM ===

  app.get('/api/customer/products', (req, res) => {
    res.json({ status: 'success', data: 'Products list for Customers' });
  });

  app.get('/api/seller/dashboard', (req, res) => {
    res.json({ status: 'success', data: 'Seller Analytics & Inventory data' });
  });

  app.get('/api/admin/users', (req, res) => {
    res.json({ status: 'success', data: 'List of all platform users (Sellers, Delivery, Customers)' });
  });

  app.get('/api/delivery/routes', (req, res) => {
    res.json({ status: 'success', data: 'Optimized delivery routes around Ramanujganj' });
  });

  // AI Image Generation Endpoint
  app.post('/api/seller/generate-images', async (req, res) => {
    try {
      const { name, category, description, brand, color, size } = req.body;
      
      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({ error: 'Gemini API key is not configured' });
      }
      
      const { GoogleGenAI } = await import('@google/genai');
      const ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: {
          headers: { 'User-Agent': 'aistudio-build' }
        }
      });

      const prompt = `Professional e-commerce product photography of:
Product: ${name}
Brand: ${brand || 'Generic'}
Category: ${category}
Color: ${color || 'Standard'}
Size/Details: ${size || 'Standard'}
Description: ${description}

Style: High quality studio lighting, solid white background, clean removed background, optimized for e-commerce store catalog. Realistic, detailed, 4k.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-image-preview',
        contents: {
          parts: [{ text: prompt }]
        },
        config: {
          imageConfig: {
            aspectRatio: "1:1",
            imageSize: "1K"
          }
        }
      });

      const generatedImages: string[] = [];
      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          generatedImages.push(`data:${part.inlineData.mimeType || 'image/jpeg'};base64,${part.inlineData.data}`);
        }
      }

      if (generatedImages.length > 0) {
        res.json({ success: true, images: generatedImages });
      } else {
        res.status(500).json({ error: 'No images generated' });
      }
    } catch (error: any) {
      console.error('Image Generation Error:', error);
      res.status(500).json({ error: error.message || 'Failed to generate images' });
    }
  });

  // Database Update Endpoint (Mock)
  app.post('/api/products/update-image', (req, res) => {
    const { id, imageUrl } = req.body;
    console.log(`[Database] Automatically updated image for Product ID ${id}`);
    // In a real app with MongoDB:
    // await Product.findByIdAndUpdate(id, { image: imageUrl });
    res.json({ success: true, message: 'Database updated successfully' });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    // Important: In production with React Router, fall back to index.html
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Use httpServer to listen so that Socket.IO and Express share the port
  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Ramanujganj Mart Backend Ecosystem running on http://localhost:${PORT}`);
  });
}

startServer();
