
export const simulationVertexShader = `
varying vec2 vUv;
void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

// --------------------------------------------------------------------------------
// POSITION SIMULATION
// --------------------------------------------------------------------------------
export const updatePositionFragmentShader = `
uniform sampler2D tPosition;
uniform sampler2D tMask;     // Webcam input (User is white)
uniform float uTime;
uniform float uDecay;        // How fast trail fades
uniform float uSpeed;        // Drift speed
uniform vec2 uDirection;     // General drift direction
uniform float uNoiseScale;   // Turbulence amount

varying vec2 vUv;

// Simple pseudo-random
float rand(vec2 co){
    return fract(sin(dot(co.xy ,vec2(12.9898,78.233))) * 43758.5453);
}

void main() {
    vec2 uv = vUv;
    
    // 1. Read current state
    vec4 posData = texture2D(tPosition, uv);
    vec3 currentPos = posData.rgb;
    float life = posData.a; 

    // 2. Calculate home position (grid mapped to 3D space)
    float aspect = 1.33; 
    vec3 homePos = vec3(
        (uv.x - 0.5) * 25.0 * aspect,
        (uv.y - 0.5) * 25.0,
        0.0 
    );

    // 3. Read webcam mask
    vec4 maskColor = texture2D(tMask, uv);
    float presence = maskColor.r; 

    // 4. IDLE ATTRACTOR - Always keep some movement even without webcam input
    // Create a moving attractor point
    float time = uTime * 0.5;
    vec2 attractorCenter = vec2(sin(time) * 0.3 + 0.5, cos(time * 0.7) * 0.3 + 0.5);
    float distToAttractor = distance(uv, attractorCenter);
    
    // If no webcam presence, use attractor
    if (presence < 0.1) {
        // Force presence based on distance to attractor
        presence = smoothstep(0.3, 0.0, distToAttractor); // 1.0 at center, 0.0 at edge
        presence = max(presence, 0.1); // Always have some minimum presence
    }

    vec3 nextPos = currentPos;
    float nextLife = life;

    // 5. SPAWN/RESPAWN Logic
    if (presence > 0.2) {
        // Active: Spawn at home position
        nextPos = homePos;
        nextLife = 1.0; 
    } else {
        // Decay and Drift
        if (life > 0.01) {
            nextLife = life - uDecay;
            
            // Parametric Drift with noise
            vec3 noise = vec3(
                sin(currentPos.y * 3.0 * uNoiseScale + uTime),
                cos(currentPos.x * 4.0 * uNoiseScale + uTime),
                sin(currentPos.z * 5.0 * uNoiseScale)
            ) * 0.1;
            
            // Directional bias + Noise
            vec3 drift = (vec3(uDirection, 0.0) + noise) * uSpeed;
            nextPos += drift;
        } else {
            // Dead particle: Reset but with low life to be picked up next frame
            nextPos = homePos; 
            nextLife = 0.05; // Small life so it's ready to respawn
        }
    }

    gl_FragColor = vec4(nextPos, clamp(nextLife, 0.0, 1.0));
}
`;

// --------------------------------------------------------------------------------
// RENDER SHADER (Vertex) - Unchanged mostly but good to keep consistent
// --------------------------------------------------------------------------------
export const particleRenderVertexShader = `
uniform sampler2D tPosition;
uniform float uPointSize;

attribute vec2 reference;
varying float vLife;
varying vec2 vUv;

void main() {
    vUv = reference;
    vec4 posData = texture2D(tPosition, reference);
    vec3 pos = posData.rgb;
    float life = posData.a;
    vLife = life;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    
    gl_PointSize = uPointSize * life * (15.0 / -mvPosition.z);
    
    if (life <= 0.01) gl_PointSize = 0.0;
}
`;

// --------------------------------------------------------------------------------
// RENDER SHADER (Fragment)
// --------------------------------------------------------------------------------
export const particleRenderFragmentShader = `
varying float vLife;
varying vec2 vUv;

uniform vec3 uColor1; // Core
uniform vec3 uColor2; // Mid
uniform vec3 uColor3; // Edge

void main() {
    if (vLife <= 0.01) discard;

    vec2 coord = gl_PointCoord - vec2(0.5);
    float dist = length(coord);
    if (dist > 0.5) discard;
    
    vec3 finalColor = uColor3;
    
    if (vLife > 0.8) {
        finalColor = mix(uColor2, uColor1, (vLife - 0.8) / 0.2);
    } else if (vLife > 0.4) {
        finalColor = mix(uColor3, uColor2, (vLife - 0.4) / 0.4);
    } else {
         finalColor = mix(vec3(0.0), uColor3, vLife / 0.4);
    }

    float alpha = (1.0 - smoothstep(0.0, 0.5, dist)) * vLife;

    gl_FragColor = vec4(finalColor, alpha);
}
`;
