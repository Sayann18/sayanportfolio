import { memo } from 'react'
import { motion } from 'framer-motion'
import ProjectFlipbook from '../components/ProjectFlipbook'
import projects from '../data/projects'

const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.06,
    },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.55,
      ease: [0.25, 0.46, 0.45, 0.94],
    },
  },
}

const FeaturedProjects = () => {
  return (
    <section
      id="projects"
      className="projects-section relative px-4 sm:px-6 lg:px-8 overflow-hidden"
    >
      <div className="max-w-7xl mx-auto">
        <div className="section-label reveal">Projects</div>

        <motion.div
          className="projects-section__heading text-center reveal"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          variants={containerVariants}
        >

          <motion.div variants={itemVariants} className="projects-section__rule" />
        </motion.div>

        <motion.div
          className="mt-7 sm:mt-9 reveal"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.12 }}
          variants={itemVariants}
        >
          <ProjectFlipbook projects={projects} />
        </motion.div>
      </div>
    </section>
  )
}

export default memo(FeaturedProjects)
