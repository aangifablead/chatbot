const mongoose = require('mongoose');

const connectDB = async () => {
    try{
        const conn = await mongoose.connect( "mongodb://localhost:27017/ChatApp");
        console.log("MongoDB connected successfully");
        return conn;
    }catch(err){
        console.error("MongoDB connection failed:", err.message);
        return null;
    }
};

module.exports = connectDB;