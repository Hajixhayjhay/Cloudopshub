#!/bin/bash
exec > >(tee /var/log/userdata.log) 2>&1

# SSM Agent
snap install amazon-ssm-agent --classic || true
systemctl enable snap.amazon-ssm-agent.amazon-ssm-agent || true
systemctl start snap.amazon-ssm-agent.amazon-ssm-agent || true

# Docker
apt update -y
apt install docker.io unzip -y
systemctl start docker
systemctl enable docker

# AWS CLI v2
cd /tmp
curl -O https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip
unzip awscli-exe-linux-x86_64.zip
./aws/install

echo "Setup complete!"