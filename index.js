const express = require('express')
const mongoose = require('mongoose')
const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken'); 
const userModel = require('./Schemas/userSchema');
const bookModel = require('./Schemas/bookSchema');

const app = express();
app.use(express.json())

app.post('/register',(req,res)=>{
    let userCred = req.body;
    try{
        bcrypt.hash(userCred.password,10,async(err,hashp)=>{
            if(hashp){
            userCred.password = hashp;
            let data = await userModel.create(userCred);
            res.status(201).send({"message":"User created"})
            }
        })
    }
    catch(err){
    console.log(err)
    }
})

app.post('/login',async (req,res)=>{
    let userCred = req.body;
    try{
        let data = await userModel.findOne({email:userCred.email})
        if(!data){
            res.send({"message":"User not found"})
        }
        else{
            bcrypt.compare(userCred.password,data.password,(err,success)=>{
                if(success){
                    jwt.sign(userCred.email,"Token@9907",(err,token)=>{
                        if(token){
                            res.send({"message":"Login successfull","Token":token})
                        }
                         else{
                            res.send({"message":"Token not generated"})
                        }
                    })
                }
                else{
                    res.send({"message":"Incorrect password"})
                }
            })
        }
    }
    catch(err){
        console.log(err)
    }
})

app.get('/books',async(req,res)=>{
    try{
        let data = await bookModel.find()
        res.send(data);
    }
    catch(err){
        console.log(err)
    }
})





mongoose.connect("mongodb://localhost:27017/NovelNest")
.then(()=>console.log("Connected to Database"))
.catch((err)=>console.log(err))
app.listen(3000,()=>{
    console.log("Server running on port 3000")
})