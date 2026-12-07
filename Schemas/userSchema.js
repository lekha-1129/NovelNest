const mongoose = require('mongoose')
let userSchema = mongoose.Schema({
    name:{
        type:String,
        required:[true,"Name Is Required"],
        minlength:[3,"Minimum 3 characters is required."]
    },
    age:{
        type:Number,
        required:[true,"Age Is Required"],
        min:[16,"Minimum age should be 16"]
    },
    email:{
        type:String,
        required:[true,"Email Is Required"],
        unique:true
    },
    password:{
        type:String,
        required:[true,"Password Is Required"],
    },
    role:{
        type:String,
        required:[true,"Role Is Required"],
        enum:["user","admin"]
    }
},{timestamps:true})

let userModel = mongoose.model("users",userSchema);

module.exports = userModel;