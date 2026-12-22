// The skills map on skills.html. A skill only belongs here if at least one
// project or job below shows it. `proof` lists project slugs from
// data/projects.js, or job ids from `jobs` (written with an @).
export const jobs = {
  "@toshiba": "Toshiba",
  "@opentech": "OpenTech Designs",
  "@motorsports": "UTS Motorsports"
};

export const disciplines = [
  {
    id: "mechanical",
    label: "Mechanical",
    skills: [
      { name: "SolidWorks", proof: ["robo-arm", "mecanum-wheel-study", "john-stm", "test-bench-vehicle", "helical-heat-exchanger", "@opentech", "@motorsports"] },
      { name: "Mechanism design", proof: ["robo-arm", "mecanum-wheel-study"] },
      { name: "3D printing", proof: ["mecanum-wheel-study", "helical-heat-exchanger"] },
      { name: "FEA", proof: ["robo-arm", "@motorsports"] },
      { name: "Fusion 360", proof: ["mecanum-wheel-study"] },
      { name: "AS 1100 drawings", proof: ["@opentech"] },
      { name: "CAD automation", proof: ["@opentech"] },
      { name: "Controlled documentation", proof: ["@toshiba", "@opentech"] }
    ]
  },
  {
    id: "electronics",
    label: "Electronics",
    skills: [
      { name: "Altium PCB design", proof: ["john-stm", "solid-connections"] },
      { name: "STM32 hardware", proof: ["john-stm"] },
      { name: "Power and charging", proof: ["john-stm"] },
      { name: "ESP32 firmware", proof: ["solid-connections"] }
    ]
  },
  {
    id: "robotics",
    label: "Robotics and software",
    skills: [
      { name: "Python", proof: ["robo-arm", "forestguard", "holoassist-ai"] },
      { name: "ROS 2", proof: ["holoassist", "holoassist-ai", "forestguard"] },
      { name: "Robot simulation", proof: ["holoassist-ai", "forestguard", "matlab-welding-robot"] },
      { name: "Robot kinematics", proof: ["robo-arm", "matlab-welding-robot"] },
      { name: "Computer vision", proof: ["holoassist", "forestguard"] },
      { name: "Copilot Studio", proof: ["@toshiba"] },
      { name: "Workflow automation", proof: ["@toshiba", "@opentech"] },
      { name: "MATLAB", proof: ["matlab-welding-robot"] },
      { name: "Reinforcement learning", proof: ["holoassist-ai"] },
      { name: "Blender", proof: ["robo-arm", "forestguard"] }
    ]
  }
];
