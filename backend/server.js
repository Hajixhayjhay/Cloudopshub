const express = require('express');
const cors = require('cors');
const AWS = require('aws-sdk');

const app = express();
const PORT = process.env.PORT || 3000;
const ENV = process.env.NODE_ENV || 'development';
const REGION = process.env.AWS_REGION || 'us-east-1';

app.use(cors());
app.use(express.json());

// Configure AWS SDK
AWS.config.update({ region: REGION });

const ec2 = new AWS.EC2();
const rds = new AWS.RDS();
const s3 = new AWS.S3();
const cloudwatch = new AWS.CloudWatch();

// Health check
app.get('/health', (req, res) => {
  res.json({
    message: 'CloudOpsHub API is running!',
    environment: ENV,
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// EC2 Instances
app.get('/api/ec2', async (req, res) => {
  try {
    const data = await ec2.describeInstances({}).promise();
    const instances = [];
    data.Reservations.forEach(reservation => {
      reservation.Instances.forEach(instance => {
        const nameTag = instance.Tags?.find(t => t.Key === 'Name');
        instances.push({
          id: instance.InstanceId,
          name: nameTag ? nameTag.Value : 'Unnamed',
          type: instance.InstanceType,
          state: instance.State.Name,
          publicIp: instance.PublicIpAddress || 'N/A',
          privateIp: instance.PrivateIpAddress || 'N/A',
          launchTime: instance.LaunchTime,
          az: instance.Placement.AvailabilityZone,
        });
      });
    });
    res.json({ instances, count: instances.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// RDS Instances
app.get('/api/rds', async (req, res) => {
  try {
    const data = await rds.describeDBInstances({}).promise();
    const databases = data.DBInstances.map(db => ({
      id: db.DBInstanceIdentifier,
      engine: `${db.Engine} ${db.EngineVersion}`,
      status: db.DBInstanceStatus,
      class: db.DBInstanceClass,
      storage: `${db.AllocatedStorage} GB`,
      multiAz: db.MultiAZ,
      endpoint: db.Endpoint ? db.Endpoint.Address : 'N/A',
    }));
    res.json({ databases, count: databases.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// S3 Buckets
app.get('/api/s3', async (req, res) => {
  try {
    const data = await s3.listBuckets({}).promise();
    const buckets = await Promise.all(
      data.Buckets.map(async bucket => {
        try {
          const location = await s3.getBucketLocation({ Bucket: bucket.Name }).promise();
          return {
            name: bucket.Name,
            created: bucket.CreationDate,
            region: location.LocationConstraint || 'us-east-1',
          };
        } catch {
          return { name: bucket.Name, created: bucket.CreationDate, region: 'unknown' };
        }
      })
    );
    res.json({ buckets, count: buckets.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// CloudWatch - CPU metrics for EC2
app.get('/api/metrics', async (req, res) => {
  try {
    const endTime = new Date();
    const startTime = new Date(endTime - 3600000); // last 1 hour

    const params = {
      MetricName: 'CPUUtilization',
      Namespace: 'AWS/EC2',
      Period: 300,
      StartTime: startTime,
      EndTime: endTime,
      Statistics: ['Average'],
      Dimensions: [],
    };

    const data = await cloudwatch.getMetricStatistics(params).promise();
    const datapoints = data.Datapoints.sort((a, b) => new Date(a.Timestamp) - new Date(b.Timestamp));

    res.json({
      metric: 'CPUUtilization',
      unit: '%',
      datapoints: datapoints.map(dp => ({
        time: dp.Timestamp,
        value: Math.round(dp.Average * 100) / 100,
      })),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`CloudOpsHub API running on port ${PORT} in ${ENV} mode`);
});