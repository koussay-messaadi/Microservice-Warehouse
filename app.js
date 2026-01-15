const express = require('express');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const db = require('./config/db');
const YAML = require('yamljs'); 
const swaggerUi = require('swagger-ui-express'); 

dotenv.config();

const app = express();

const swaggerDocument = YAML.load('./swagger.yaml'); 


app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

app.use(express.json());


db();


app.use('/api/boutiques', require('./routes/boutique'));
app.use('/api/warehouses', require('./routes/warehouse'));
app.use('/api/reports', require('./routes/report'));

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'microservice-warehouse' }));

app.use((req, res) => res.status(404).json({ error: 'Route not found' }));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));