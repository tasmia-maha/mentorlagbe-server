import express from 'express';
import "dotenv/config"
import cors from 'cors';
import { connectDB } from './src/config/db.js';


const app = express();
const port = process.env.PORT || 5000;

app.use(express.json());
app.use(cors({
  origin:process.env.CLIENT_URL,
  credentials:true
}));

app.get('/', (req, res) => {
  res.status(200).json({
    success:true,
    message:"Welcome to MentorLagbe API",
  });
});

const startServer=async()=>{
  try{
    await connectDB();
    app.listen(port, () => {
    console.log(`MentorLagbe server running on port ${port}`);
    });
  }catch(error){
    console.error("Server startup failed",error.message);
    process.exit(1);
    }
}
  
startServer()

