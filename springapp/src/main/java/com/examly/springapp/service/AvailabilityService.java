package com.examly.springapp.service;

import java.time.LocalTime;
import java.util.List;
import java.util.Optional;
import java.util.ArrayList;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.examly.springapp.model.Doctor;
import com.examly.springapp.model.DoctorAvailability;
import com.examly.springapp.repository.DoctorAvailabilityRepository;
import com.examly.springapp.repository.DoctorRepository;

@Service
public class AvailabilityService {

    @Autowired
    private DoctorAvailabilityRepository availabilityRepository;

    @Autowired
    private DoctorRepository doctorRepository;

    public boolean isAvailable(String doctorId, String dayOfWeek, String timeSlot) {
        try {
            Long docId = Long.parseLong(doctorId);
            Doctor doctor = doctorRepository.findById(docId).orElse(null);
            
            if (doctor == null) {
                return false;
            }

            Optional<DoctorAvailability> availability = availabilityRepository
                .findByDoctorAndDayOfWeek(doctor, dayOfWeek.toUpperCase());

            if (availability.isEmpty() || !availability.get().getIsActive()) {
                return false;
            }

            List<String> timeSlots = availability.get().getTimeSlots();
            
            String formattedTime = formatTimeForComparison(timeSlot);
            
            return timeSlots != null && timeSlots.contains(formattedTime);
            
        } catch (Exception e) {
            System.err.println("Error checking availability: " + e.getMessage());
            return false;
        }
    }

    public List<String> getAvailableTimeSlots(Long doctorId, String dayOfWeek) {
        try {
            Doctor doctor = doctorRepository.findById(doctorId).orElse(null);
            
            if (doctor == null) {
                return List.of();
            }

            Optional<DoctorAvailability> availability = availabilityRepository
                .findByDoctorAndDayOfWeek(doctor, dayOfWeek.toUpperCase());

            if (availability.isEmpty() || !availability.get().getIsActive()) {
                return List.of();
            }

            return availability.get().getTimeSlots();
            
        } catch (Exception e) {
            System.err.println("Error getting available time slots: " + e.getMessage());
            return List.of();
        }
    }

    
    public List<DoctorAvailability> getDoctorAvailability(Long doctorId) {
        try {
            Doctor doctor = doctorRepository.findById(doctorId).orElse(null);
            if (doctor == null) {
                return List.of();
            }
            return availabilityRepository.findByDoctorAndIsActive(doctor, true);
        } catch (Exception e) {
            System.err.println("Error getting doctor availability: " + e.getMessage());
            return List.of();
        }
    }

    
    @Transactional
    public List<DoctorAvailability> setDoctorAvailability(String doctorId, List<AvailabilityData> availabilityList) {
        try {
            Long docId = Long.parseLong(doctorId);
            Doctor doctor = doctorRepository.findById(docId)
                .orElseThrow(() -> new IllegalArgumentException("Doctor not found with ID: " + doctorId));

            List<DoctorAvailability> existingAvailability = availabilityRepository.findByDoctor(doctor);
            availabilityRepository.deleteAll(existingAvailability);

            List<DoctorAvailability> newAvailability = new ArrayList<>();
            
            for (AvailabilityData data : availabilityList) {
                if (data.getTimeSlots() != null && !data.getTimeSlots().isEmpty()) {
                    DoctorAvailability availability = new DoctorAvailability();
                    availability.setDoctor(doctor);
                    availability.setDayOfWeek(data.getDayOfWeek().toUpperCase());
                    availability.setTimeSlots(data.getTimeSlots());
                    availability.setIsActive(data.isActive());
                    
                    newAvailability.add(availability);
                }
            }

            return availabilityRepository.saveAll(newAvailability);
            
        } catch (Exception e) {
            System.err.println("Error setting doctor availability: " + e.getMessage());
            throw new RuntimeException("Failed to update availability: " + e.getMessage());
        }
    }

    
    public String getDoctorIdByEmail(String email) {
        try {
            Optional<Doctor> doctor = doctorRepository.findByEmail(email);
            return doctor.map(d -> d.getId().toString()).orElse(null);
        } catch (Exception e) {
            System.err.println("Error getting doctor by email: " + e.getMessage());
            return null;
        }
    }

    
    @Transactional
    public void deleteDoctorAvailability(String doctorId) {
        try {
            Long docId = Long.parseLong(doctorId);
            Doctor doctor = doctorRepository.findById(docId)
                .orElseThrow(() -> new IllegalArgumentException("Doctor not found with ID: " + doctorId));

            List<DoctorAvailability> availability = availabilityRepository.findByDoctor(doctor);
            availabilityRepository.deleteAll(availability);
            
        } catch (Exception e) {
            System.err.println("Error deleting doctor availability: " + e.getMessage());
            throw new RuntimeException("Failed to delete availability: " + e.getMessage());
        }
    }

    
    public boolean isDoctorOwner(String doctorId, String email) {
        try {
            String ownerDoctorId = getDoctorIdByEmail(email);
            return doctorId.equals(ownerDoctorId);
        } catch (Exception e) {
            return false;
        }
    }

    
    public List<Doctor> getAvailableDoctors(String dayOfWeek, String timeSlot) {
        try {
            List<DoctorAvailability> availabilities = availabilityRepository
                .findByDayOfWeekAndIsActive(dayOfWeek.toUpperCase(), true);

            return availabilities.stream()
                .filter(availability -> availability.getTimeSlots().contains(formatTimeForComparison(timeSlot)))
                .map(DoctorAvailability::getDoctor)
                .distinct()
                .collect(Collectors.toList());
                
        } catch (Exception e) {
            System.err.println("Error getting available doctors: " + e.getMessage());
            return List.of();
        }
    }

    
    private String formatTimeForComparison(String timeSlot) {
        try {
            if (timeSlot.contains(":")) {
                String[] parts = timeSlot.split(":");
                int hour = Integer.parseInt(parts[0]);
                int minute = Integer.parseInt(parts[1]);
                return String.format("%02d:%02d", hour, minute);
            }
            return timeSlot;
        } catch (Exception e) {
            return timeSlot;
        }
    }

    public static class AvailabilityData {
        private String dayOfWeek;
        private List<String> timeSlots;
        private boolean isActive;

        public AvailabilityData() {}

        public AvailabilityData(String dayOfWeek, List<String> timeSlots, boolean isActive) {
            this.dayOfWeek = dayOfWeek;
            this.timeSlots = timeSlots;
            this.isActive = isActive;
        }

        public String getDayOfWeek() { return dayOfWeek; }
        public void setDayOfWeek(String dayOfWeek) { this.dayOfWeek = dayOfWeek; }

        public List<String> getTimeSlots() { return timeSlots; }
        public void setTimeSlots(List<String> timeSlots) { this.timeSlots = timeSlots; }

        public boolean isActive() { return isActive; }
        public void setIsActive(boolean active) { isActive = active; }
    }
}