const express = require("express");
const app = express();
const path = require("path");
const bodyParser = require("body-parser");
require("dotenv").config({ path: path.resolve(__dirname, 'credentialsDontPost/.env') }) 
const { MongoClient, ServerApiVersion } = require('mongodb');
app.set("views", path.resolve(__dirname, "templates"));
app.set("view engine", "ejs");
process.stdin.setEncoding("utf8");
app.use(bodyParser.urlencoded({extended:false}));
const user = process.env.MONGO_DB_USERNAME;
const pass = process.env.MONGO_DB_PASSWORD;
const dbName = process.env.MONGO_DB_NAME;
const ytKey = process.env.YOUTUBE_API_KEY;
const collection = process.env.MONGO_COLLECTION;
const uri = `mongodb+srv://${user}:${pass}@cluster0.au0f2.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;
const client = new MongoClient(uri, { serverApi: ServerApiVersion.v1 });

const portNumber = 5000;
app.listen(portNumber);


app.get("/", (req, res) => {
    res.render("index");
});


app.get("/ytform", (req, res) => {
    res.render("ytform");
});

app.post("/player", async function(req, res) {
    const appInfo = {name : req.body.name, url: req.body.url};
    const youtubeRegex = /https:\/\/www\.youtube\.com\/watch\?v=([a-zA-Z0-9_-]+)/;
    const id = req.body.url.match(youtubeRegex);
    const curvidInfo = {Title : "holder", view: 1, update: new Date(), yturl : id[1]};
    console.log(id[1]);
    try {
        await client.connect();
        await fetch(`https://www.googleapis.com/youtube/v3/videos?id=${id[1]}&key=${ytKey}&part=snippet,statistics`).then(
            res => res.json()).then(data => {
                curvidInfo.Title = data.items[0].snippet.title;
                curvidInfo.view = Number(data.items[0].statistics.viewCount);
                curvidInfo.update = new Date(data.items[0].snippet.publishedAt);
            });
        const vidMongoEntry = {title : curvidInfo.Title, linktovid : req.body.url, person : req.body.name};
        await client.db(dbName).collection(collection).insertOne(vidMongoEntry);
    } catch (e) {
        console.error(e);
    } finally {
        await client.close();
        res.render("player", curvidInfo);
    } 
});



app.get("/prev", async function(req, res) {
    try {
        await client.connect();
        let filter = {};
        const cursor = await client.db(dbName)
                        .collection(collection)
                        .find(filter);
        const result = await cursor.toArray();
        let answer = `<table border='1'><thead><td style="text-align: center"><strong>Youtube Video Title</strong></td><td style="text-align: center"><strong>Link</strong></td><td></strong>Accessed By</strong></td></thead>`;
        result.forEach((video) => {
            answer += `<tr><td>${video.title}</td><td>${video.linktovid}</td><td>${video.person}</td></tr>`
        }, answer);
        answer += `</table>`
        const prev = { prev: answer};
        res.render("prev", prev);
    } catch (e) {
        console.error(e);
    } finally {
        await client.close();
    }
});





