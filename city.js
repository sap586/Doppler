import * as THREE from 'three';
import { createNavigation } from './navigation.js';

const TRAFFIC = {
    cars: {
        intervalSeconds: 1,
        lanes: 2,
        speed: 12
    },
    pedestrians: {
        intervalSeconds: 3,
        maxGroupSize: 5,
        speed: 2.1
    }
};

let laneCount = TRAFFIC.cars.lanes;
const clock = new THREE.Clock();
let simulationTime = 0;

//
// Scene
//
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);

//
// Camera
//
const camera = new THREE.PerspectiveCamera(
    60,
    window.innerWidth/window.innerHeight,
    0.1,
    1000
);

camera.position.set(40,30,60);
camera.lookAt(0,0,0);

//
// Renderer
//
const renderer = new THREE.WebGLRenderer({antialias:true});
renderer.setSize(window.innerWidth,window.innerHeight);
renderer.shadowMap.enabled = true;

document.body.appendChild(renderer.domElement);


//
// Navigation
//
const controls =
    createNavigation(
        camera,
        renderer
    );

//
// Lights
//
const ambient = new THREE.AmbientLight(0xffffff,1.4);
scene.add(ambient);

const sun = new THREE.DirectionalLight(0xffffff,2);
sun.position.set(50,100,50);
scene.add(sun);

//
// Ground
//
const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(200,200),
    new THREE.MeshStandardMaterial({
        color:0x3b7d3b
    })
);

grass.rotation.x = -Math.PI/2;
scene.add(grass);

//
// Road
//
const road = new THREE.Mesh(
    new THREE.PlaneGeometry(30,180),
    new THREE.MeshStandardMaterial({
        color:0x222222
    })
);

road.rotation.x=-Math.PI/2;
road.position.y=0.01;

scene.add(road);

//
// Footpaths
//
function createFootpath(x){

    const fp = new THREE.Mesh(
        new THREE.PlaneGeometry(8,180),
        new THREE.MeshStandardMaterial({
            color:0xcccccc
        })
    );

    fp.rotation.x=-Math.PI/2;
    fp.position.set(x,0.02,0);

    scene.add(fp);
}

createFootpath(-19);
createFootpath(19);

//
// Lane markings
//
const laneMarkings = [];

function updateLaneMarkings(){

    laneMarkings.forEach(mark=>{
        scene.remove(mark);
        mark.geometry.dispose();
        mark.material.dispose();
    });
    laneMarkings.length = 0;

    const roadWidth = 30;

    for(let lane=1;lane<laneCount;lane++){

        const x = -roadWidth/2 + roadWidth/laneCount*lane;

        for(let z=-85;z<90;z+=10){

            const mark = new THREE.Mesh(
                new THREE.BoxGeometry(0.15,0.05,5),
                new THREE.MeshStandardMaterial({
                    color:0xffffff
                })
            );

            mark.position.set(x,0.05,z);
            scene.add(mark);
            laneMarkings.push(mark);
        }
    }
}

updateLaneMarkings();

//
// Buildings
//
function createBuilding(){

    const h = 10 + Math.random()*25;

    const b = new THREE.Mesh(
        new THREE.BoxGeometry(12,h,12),
        new THREE.MeshStandardMaterial({
            color:new THREE.Color(
                0.5+Math.random()*0.3,
                0.5+Math.random()*0.3,
                0.5+Math.random()*0.3
            )
        })
    );

    b.position.y = h/2;

    return b;
}

for(let z=-80;z<=80;z+=20){

    const left = createBuilding();
    left.position.x = -35;
    left.position.z = z;
    scene.add(left);

    const right = createBuilding();
    right.position.x = 35;
    right.position.z = z;
    scene.add(right);
}

//
// Trees
//
function createTree(){

    const tree = new THREE.Group();

    const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.4,0.6,3),
        new THREE.MeshStandardMaterial({
            color:0x8b4513
        })
    );

    trunk.position.y=1.5;

    const leaves = new THREE.Mesh(
        new THREE.SphereGeometry(2,16,16),
        new THREE.MeshStandardMaterial({
            color:0x228822
        })
    );

    leaves.position.y=4;

    tree.add(trunk);
    tree.add(leaves);

    return tree;
}

for(let z=-90;z<=90;z+=12){

    const t1 = createTree();
    t1.position.set(-28,0,z);

    const t2 = createTree();
    t2.position.set(28,0,z);

    scene.add(t1);
    scene.add(t2);
}

//
// Cars
//
const cars=[];
let nextCarLaneIndex = 0;
let nextCarSpawnTime = 0;
const CAR_LENGTH = 6;
const CAR_FOLLOWING_GAP = 4;

function createCar(color){

    const car = new THREE.Group();

    const body = new THREE.Mesh(
        new THREE.BoxGeometry(3,1.5,6),
        new THREE.MeshStandardMaterial({color})
    );

    body.position.y=1;

    car.add(body);

    return car;
}

function getLaneX(laneIndex){

    const roadWidth = 30;
    const laneWidth = roadWidth / laneCount;

    return -roadWidth/2 + laneWidth*(laneIndex + 0.5);
}

function spawnCar(){

    const laneIndex = nextCarLaneIndex % laneCount;
    const direction = laneIndex % 2 === 0 ? 1 : -1;
    const car = createCar(
        new THREE.Color().setHSL(Math.random(),0.8,0.5)
    );

    nextCarLaneIndex++;
    car.position.set(
        getLaneX(laneIndex),
        0,
        direction > 0 ? -90 : 90
    );
    car.rotation.y = direction < 0 ? Math.PI : 0;
    car.userData.speed = TRAFFIC.cars.speed;
    car.userData.direction = direction;
    scene.add(car);
    cars.push(car);
}

function updateLaneCount(newLaneCount){

    laneCount = newLaneCount;
    updateLaneMarkings();

    cars.forEach(car=>scene.remove(car));
    cars.length = 0;
    nextCarLaneIndex = 0;
    nextCarSpawnTime = simulationTime;
}

//
// People
//
const people=[];
let nextPedestrianSide = 0;
let nextPedestrianSpawnTime = 0;
const PEDESTRIAN_GAP = 2.2;

function createPerson(clothingColor){

    const person = new THREE.Group();

    const body = new THREE.Mesh(
        new THREE.BoxGeometry(
            0.8,2.5,0.8
        ),
        new THREE.MeshStandardMaterial({
            color:clothingColor
        })
    );

    body.position.y=1.4;

    const head = new THREE.Mesh(
        new THREE.SphereGeometry(
            0.45,
            12,
            12
        ),
        new THREE.MeshStandardMaterial({
            color:0xffcc99
        })
    );

    head.position.y=3.1;

    person.add(body);
    person.add(head);

    return person;
}

function spawnPedestrianGroup(){

    const groupSize = 1 + Math.floor(
        Math.random() * TRAFFIC.pedestrians.maxGroupSize
    );
    const sideIndex = nextPedestrianSide % 2;
    const group = new THREE.Group();
    const rows = Math.ceil(groupSize / 2);

    nextPedestrianSide++;

    for(let i=0;i<groupSize;i++){

        const person = createPerson(
            new THREE.Color().setHSL(Math.random(),0.55,0.5)
        );
        const column = i % 2;
        const row = Math.floor(i / 2);
        const columnsInRow = Math.min(2, groupSize - row * 2);

        person.position.set(
            (column - (columnsInRow - 1) / 2) * 1.1,
            0,
            (row - (rows - 1) / 2) * 1.1
        );

        group.add(person);
    }

    group.position.set(
        sideIndex === 0 ? -19 : 19,
        0,
        -90
    );
    group.userData.speed = TRAFFIC.pedestrians.speed;
    scene.add(group);
    people.push(group);

    return groupSize;
}

function getMinimumCarInterval(){

    return (CAR_LENGTH + CAR_FOLLOWING_GAP) / TRAFFIC.cars.speed;
}

function getMinimumPedestrianInterval(groupSize){

    const groupLength = Math.ceil(groupSize / 2) * 1.1;

    return (groupLength + PEDESTRIAN_GAP) / TRAFFIC.pedestrians.speed;
}

//
// Animation
//
function animate(){

    requestAnimationFrame(animate);

    const deltaTime = Math.min(clock.getDelta(),0.05);
    simulationTime += deltaTime;

    if(simulationTime >= nextCarSpawnTime){

        spawnCar();

        const randomInterval =
            TRAFFIC.cars.intervalSeconds * (0.8 + Math.random()*0.4);

        nextCarSpawnTime =
            simulationTime + Math.max(randomInterval,getMinimumCarInterval());
    }

    if(simulationTime >= nextPedestrianSpawnTime){

        const groupSize = spawnPedestrianGroup();
        const randomInterval =
            TRAFFIC.pedestrians.intervalSeconds * (0.8 + Math.random()*0.4);

        nextPedestrianSpawnTime =
            simulationTime + Math.max(
                randomInterval,
                getMinimumPedestrianInterval(groupSize)
            );
    }

    //
    // Cars
    //
    for(let i=cars.length-1;i>=0;i--){

        const car = cars[i];
        car.position.z +=
            car.userData.direction * car.userData.speed * deltaTime;

        const hasLeftRoad =
            car.userData.direction > 0
                ? car.position.z > 90
                : car.position.z < -90;

        if(hasLeftRoad){
            scene.remove(car);
            cars.splice(i,1);
        }
    }

    //
    // People
    //
    for(let i=people.length-1;i>=0;i--){

        const group = people[i];
        group.position.z += group.userData.speed * deltaTime;

        if(group.position.z > 90){
            scene.remove(group);
            people.splice(i,1);
        }
    }
	
	// navigation
	controls.update();

    renderer.render(
        scene,
        camera
    );
}

const groupSizeSlider = document.getElementById('group-size');
const pedestrianIntervalSlider = document.getElementById('pedestrian-interval');
const carIntervalSlider = document.getElementById('car-interval');
const laneCountSlider = document.getElementById('lane-count');

function updateControlLabels(){

    document.getElementById('group-size-value').textContent =
        `${TRAFFIC.pedestrians.maxGroupSize} max`;
    document.getElementById('pedestrian-interval-value').textContent =
        `${TRAFFIC.pedestrians.intervalSeconds.toFixed(1)} s / min ${
            getMinimumPedestrianInterval(TRAFFIC.pedestrians.maxGroupSize).toFixed(1)
        } s`;
    document.getElementById('car-interval-value').textContent =
        `${TRAFFIC.cars.intervalSeconds.toFixed(1)} s / min ${
            getMinimumCarInterval().toFixed(1)
        } s`;
    document.getElementById('lane-count-value').textContent =
        `${laneCount}`;
}

groupSizeSlider.addEventListener('input',()=>{
    TRAFFIC.pedestrians.maxGroupSize = Number(groupSizeSlider.value);
    updateControlLabels();
});

pedestrianIntervalSlider.addEventListener('input',()=>{
    TRAFFIC.pedestrians.intervalSeconds =
        Number(pedestrianIntervalSlider.value);
    updateControlLabels();
});

carIntervalSlider.addEventListener('input',()=>{
    TRAFFIC.cars.intervalSeconds = Number(carIntervalSlider.value);
    updateControlLabels();
});

laneCountSlider.addEventListener('input',()=>{
    updateLaneCount(Number(laneCountSlider.value));
    updateControlLabels();
});

updateControlLabels();
animate();

//
// Resize
//
window.addEventListener(
    'resize',
    ()=>{

        camera.aspect =
            window.innerWidth /
            window.innerHeight;

        camera.updateProjectionMatrix();

        renderer.setSize(
            window.innerWidth,
            window.innerHeight
        );
    }
);