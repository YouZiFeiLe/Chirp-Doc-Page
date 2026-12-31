cd /data/chirp &&
  mountpoint -q /mnt/offline &&
  python3 -I /root/renew-online.py /mnt/offline/server-root.chirproot
