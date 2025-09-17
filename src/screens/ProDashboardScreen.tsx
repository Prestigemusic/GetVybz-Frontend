// src/screens/ProDashboardScreen.tsx
import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, FlatList } from "react-native";
import { apiGet } from "../api/client";

interface Job {
  id: string;
  title: string;
}

export default function ProDashboardScreen() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchJobs() {
      try {
        const data = await apiGet("/api/jobs");
        setJobs(data);
      } catch (err: any) {
        console.error("Fetch jobs error:", err);
        setJobs([]);
      } finally {
        setLoading(false);
      }
    }
    fetchJobs();
  }, []);

  const renderJob = ({ item }: { item: Job }) => (
    <View style={styles.jobItem}>
      <Text style={styles.jobText}>- {item.title}</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>👷 Pro Dashboard</Text>
      {loading ? (
        <Text style={styles.loadingText}>Loading jobs...</Text>
      ) : jobs.length > 0 ? (
        <FlatList
          data={jobs}
          renderItem={renderJob}
          keyExtractor={(item) => item.id}
          style={styles.list}
        />
      ) : (
        <Text style={styles.noJobsText}>No jobs available</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#1E1E2F',
  },
  title: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  list: {
    flex: 1,
  },
  jobItem: {
    backgroundColor: '#303045',
    padding: 15,
    marginBottom: 10,
    borderRadius: 8,
  },
  jobText: {
    color: '#fff',
    fontSize: 16,
  },
  loadingText: {
    color: '#ccc',
    fontSize: 16,
    textAlign: 'center',
    marginTop: 50,
  },
  noJobsText: {
    color: '#ccc',
    fontSize: 16,
    textAlign: 'center',
    marginTop: 50,
  },
});