require("dotenv").config();
const cors = require("cors");
const express=require('express');
const app=express();
app.use(cors());
app.use(express.json())
const {userModel,TodoModel}=require('./db')
const JWT_SECRET = process.env.JWT_SECRET;
const jwt=require("jsonwebtoken")
const mongoose=require('mongoose')
const bcrypt=require('bcrypt');
const {z}=require('zod');
mongoose.connect(process.env.MONGO_URI);

app.post('/signup',async function(req,res)
{
    try{
    const requiredbody=z.object(
        {
            email:z.string().min(5).max(50).email(),
            password:z.string().min(4).max(20),
            name:z.string().min(3)
        }
    )
    const parseddatawithsuccess=requiredbody.safeParse(req.body);
    if(!parseddatawithsuccess.success)
    {
        res.send("incorrect format!.....")
    }
    else
    {
    const email=req.body.email;
    const password=req.body.password
    const name=req.body.name

    const hashpassword=await bcrypt.hash(password,10);
    await userModel.create(
        {
            email:email,
            password:hashpassword,
            name:name
        }
    )

    res.send("You are signed up")
    }
}
    catch(e)
    {
        res.status(403).send(e);
    }

    
});

app.post('/signin',  async function (req, res) {
    const email = req.body.email;
    const password = req.body.password;
    const exists = await userModel.findOne(
        {
            email:email,
            
        }
    )
    
    if(!exists)
    {
        res.status(403).send("new user... try to login")
    }
  
    const decodedpassword=await bcrypt.compare(password,exists.password)

    if(decodedpassword)
    {
        const token=jwt.sign(
            {
                id:exists._id.toString()
            }, process.env.JWT_SECRET);
        res.json({token:token});
    }
    else
    {
        res.status(403).send("invalid credentials")
    }


});
app.use(function(req, res, next)
{
    const token = req.headers.token;

    const user_data = jwt.verify(token, process.env.JWT_SECRET)
    if (user_data) {
        req._id= user_data.id;
        next();
    }
    else {
        req.status(403).send("invalid credential")
    }

})
app.post('/todo',async function (req, res) {
    const userId=req._id;
    console.log(userId);
    const title=req.body.title;
    const done=req.body.done;
    await TodoModel.create(
        {
            userId,
            title,
            done,
            
        }
    )
    res.status(200).send("Todo created")

});
app.get('/todos',async function (req, res) {
    const userId = req._id;
    const findId= await TodoModel.find({
        userId
    });
    res.send(findId);
});
// updatetodobytitle
app.put("/todo/:id", async (req, res) => {

    await TodoModel.findOneAndUpdate(
        {
            _id: req.params.id,
            userId: req._id
        },
        {
            title: req.body.title
        }
    );

    res.send("Updated");
});
app.put('/updatetodostatus', async function (req, res) {
    const done = req.body.done;
    const userId = req._id;
    const findId = await TodoModel.find({
        userId
    })
    console.log(findId)
    findId[0].done = done;
    await findId[0].save();
    res.send("Updated Todo with the new status!...");

})
app.delete('/deletetodo/:id',async function (req,res)
{

    const todoId = req.params.id;
    const userId = req._id;

    const deletedTodo = await TodoModel.findOneAndDelete({
        _id: todoId,
        userId: userId
    });

    if (deletedTodo) {
        res.send("Todo deleted");
    } else {
        res.status(404).send("Todo not found");
    }

    });

    
app.listen(process.env.PORT,()=> console.log("server is on 3000..."))