import 'dotenv/config'
import dbConnect from './db/db_connect.js'
import dns from "dns";
import app from './app.js';

dns.setServers(["8.8.8.8", "1.1.1.1"]);

const port = process.env.PORT || 3000

dbConnect()
.then(() => {
    app.listen(port, () => {
        console.log(`Server is running on port ${port}`);
    });
})
.catch((error) => {
    console.error(`DB Connection error: ${error}`)
});
